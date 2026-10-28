-- Operator statistics: how many teams sign up, get going, and come back.
-- Read in the SQL editor (or by the service role). Browsers can't reach the `ops` schema:
-- it isn't exposed through the Data API and anon/authenticated have no grants on it.
-- Everything is counted per workspace or per week, never per person.

create schema ops;
revoke all on schema ops from public, anon, authenticated;
grant usage on schema ops to service_role;

-- One row per workspace per UTC day on which someone in it changed something.
-- Rows only record that the day was active; the source rows keep only their latest
-- update time, so this table is what lets "active last month" survive later edits.
create table ops.workspace_daily_activity (
  day date not null,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  primary key (day, workspace_id)
);
create index workspace_daily_activity_workspace_idx on ops.workspace_daily_activity (workspace_id, day);

/**
 * Records the days with activity since `p_since`. Idempotent. Run hourly with the default
 * two-hour lookback so an edit is recorded before a later edit of the same row replaces its time.
 * `select ops.record_workspace_activity('-infinity')` backfills from current timestamps (approximate).
 */
create function ops.record_workspace_activity(p_since timestamptz default now() - interval '2 hours')
returns integer
language plpgsql
set search_path = ''
as $$
declare
  recorded integer;
begin
  insert into ops.workspace_daily_activity (day, workspace_id)
  select distinct (touched_at at time zone 'UTC')::date, workspace_id
  from (
    select workspace_id, created_at as touched_at from public.events
    union all select workspace_id, updated_at from public.events
    union all select workspace_id, created_at from public.tasks
    union all select workspace_id, updated_at from public.tasks
    union all select workspace_id, created_at from public.schedule_segments
    union all select workspace_id, updated_at from public.schedule_segments
    union all select workspace_id, committed_at from public.attendance_batches
    union all select workspace_id, reverted_at from public.attendance_batches
    union all select workspace_id, created_at from public.event_attachments
    union all select workspace_id, updated_at from public.event_attachments
    union all select workspace_id, created_at from public.venues
    union all select workspace_id, updated_at from public.venues
    union all select workspace_id, joined_at from public.memberships
    union all select workspace_id, created_at from public.invitations
    union all select workspace_id, decided_at from public.event_plan_drafts
    union all select workspace_id, occurred_at from public.audit_entries where actor_user_id is not null
  ) activity
  where touched_at >= p_since
  on conflict do nothing;
  get diagnostics recorded = row_count;
  return recorded;
end;
$$;

revoke all on function ops.record_workspace_activity(timestamptz) from public, anon, authenticated;
grant execute on function ops.record_workspace_activity(timestamptz) to service_role;

-- Where each workspace is on the way to a working team: an event, a to-do, and a teammate.
-- Counts are of current rows: removed to-dos and run-of-show rows are deleted for good.
create view ops.workspace_funnel as
select
  w.id as workspace_id,
  w.created_at,
  members.active as members,
  members.teammate_joined_at,
  events.total as events,
  events.first_at as first_event_at,
  tasks.total as todos,
  tasks.first_at as first_todo_at,
  (select count(*) from public.schedule_segments s where s.workspace_id = w.id and s.removed_at is null) as run_of_show_items,
  imports.total as attendance_imports,
  imports.first_at as first_import_at,
  (select count(*) from public.event_plan_drafts d where d.workspace_id = w.id and d.status = 'accepted') as drafts_accepted,
  (select count(*) from public.assistant_tokens t where t.workspace_id = w.id and t.revoked_at is null) as assistant_connections,
  case when events.first_at is not null and tasks.first_at is not null and members.teammate_joined_at is not null
    then greatest(events.first_at, tasks.first_at, members.teammate_joined_at) end as activated_at,
  (select max(a.day) from ops.workspace_daily_activity a where a.workspace_id = w.id) as last_active_day
from public.workspaces w
cross join lateral (
  select count(*) filter (where m.removed_at is null) as active,
    -- The second person to join, even if they later left.
    (select m2.joined_at from public.memberships m2 where m2.workspace_id = w.id order by m2.joined_at offset 1 limit 1) as teammate_joined_at
  from public.memberships m where m.workspace_id = w.id
) members
cross join lateral (
  select count(*) as total, min(e.created_at) as first_at from public.events e where e.workspace_id = w.id
) events
cross join lateral (
  select count(*) as total, min(t.created_at) as first_at from public.tasks t where t.workspace_id = w.id
) tasks
cross join lateral (
  select count(*) filter (where b.reverted_at is null) as total, min(b.committed_at) as first_at
  from public.attendance_batches b where b.workspace_id = w.id
) imports;

-- The week-by-week picture. Weeks start Monday, UTC.
create view ops.weekly_stats as
with weeks as (
  select week at time zone 'UTC' as starts, (week + interval '1 week') at time zone 'UTC' as ends
  from generate_series(
    date_trunc('week', coalesce((select min(created_at) from public.workspaces), now()) at time zone 'UTC'),
    date_trunc('week', now() at time zone 'UTC'),
    interval '1 week'
  ) as week
)
select
  (starts at time zone 'UTC')::date as week_starting,
  (select count(*) from auth.users u where u.created_at >= starts and u.created_at < ends) as new_accounts,
  (select count(*) from public.workspaces x where x.created_at >= starts and x.created_at < ends) as new_workspaces,
  (select count(*) from ops.workspace_funnel f where f.activated_at >= starts and f.activated_at < ends) as workspaces_activated,
  (select count(distinct a.workspace_id) from ops.workspace_daily_activity a
    where a.day >= (starts at time zone 'UTC')::date and a.day < (ends at time zone 'UTC')::date) as active_workspaces,
  (select count(*) from public.events e where e.created_at >= starts and e.created_at < ends) as events_created,
  (select count(*) from public.tasks t where t.created_at >= starts and t.created_at < ends) as todos_created,
  (select count(*) from public.attendance_batches b where b.committed_at >= starts and b.committed_at < ends) as attendance_imports,
  (select count(*) from public.event_plan_drafts d where d.status = 'accepted' and d.decided_at >= starts and d.decided_at < ends) as drafts_accepted,
  (select count(*) from public.assistant_actions a where a.created_at >= starts and a.created_at < ends) as assistant_calls
from weeks
order by week_starting desc;

-- Do teams come back after their first week, and after their first month?
-- A workspace counts once its window has fully passed.
create view ops.workspace_retention as
select
  date_trunc('week', w.created_at at time zone 'UTC')::date as cohort_week,
  count(*) as workspaces,
  count(*) filter (where w.created_at < now() - interval '30 days') as eligible_days_8_30,
  count(*) filter (where w.created_at < now() - interval '30 days' and exists (
    select 1 from ops.workspace_daily_activity a
    where a.workspace_id = w.id and a.day between (w.created_at at time zone 'UTC')::date + 7 and (w.created_at at time zone 'UTC')::date + 29
  )) as returned_days_8_30,
  count(*) filter (where w.created_at < now() - interval '90 days') as eligible_days_31_90,
  count(*) filter (where w.created_at < now() - interval '90 days' and exists (
    select 1 from ops.workspace_daily_activity a
    where a.workspace_id = w.id and a.day between (w.created_at at time zone 'UTC')::date + 30 and (w.created_at at time zone 'UTC')::date + 89
  )) as returned_days_31_90
from public.workspaces w
group by 1
order by 1 desc;

revoke all on all tables in schema ops from public, anon, authenticated;
grant select on all tables in schema ops to service_role;
grant insert on ops.workspace_daily_activity to service_role;

-- History from the timestamps rows still carry. Days whose edits were later overwritten are missing.
select ops.record_workspace_activity('-infinity');
