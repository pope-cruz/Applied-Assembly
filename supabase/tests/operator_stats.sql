-- Operator statistics: activation needs an event, a to-do and a teammate; activity survives later
-- edits; weeks and cohorts count workspaces; and no browser role can read any of it.
begin;
select plan(18);

insert into auth.users (id, email, created_at) values
 ('e5000000-0000-4000-8000-000000000001', 'stats-owner@example.test', '2026-03-02 15:00Z'),
 ('e5000000-0000-4000-8000-000000000002', 'stats-teammate@example.test', '2026-03-04 15:00Z'),
 ('e5000000-0000-4000-8000-000000000003', 'stats-solo@example.test', '2026-03-03 15:00Z');
insert into public.workspaces (id, name, timezone, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000aa', 'Stats team', 'UTC', '2026-03-02 15:00Z', '2026-03-02 15:00Z'),
 ('e5000000-0000-4000-8000-0000000000bb', 'Stats solo', 'UTC', '2026-03-03 15:00Z', '2026-03-03 15:00Z');
insert into public.memberships (id, workspace_id, user_id, role, email_normalized, joined_at, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000b1', 'e5000000-0000-4000-8000-0000000000aa', 'e5000000-0000-4000-8000-000000000001', 'owner', 'stats-owner@example.test', '2026-03-02 15:00Z', '2026-03-02 15:00Z', '2026-03-02 15:00Z'),
 ('e5000000-0000-4000-8000-0000000000b2', 'e5000000-0000-4000-8000-0000000000aa', 'e5000000-0000-4000-8000-000000000002', 'member', 'stats-teammate@example.test', '2026-03-04 15:00Z', '2026-03-04 15:00Z', '2026-03-04 15:00Z'),
 ('e5000000-0000-4000-8000-0000000000b3', 'e5000000-0000-4000-8000-0000000000bb', 'e5000000-0000-4000-8000-000000000003', 'owner', 'stats-solo@example.test', '2026-03-03 15:00Z', '2026-03-03 15:00Z', '2026-03-03 15:00Z');
insert into public.events (id, workspace_id, title, starts_at, ends_at, timezone, created_by, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000e1', 'e5000000-0000-4000-8000-0000000000aa', 'Stats night', '2026-03-20 22:00Z', '2026-03-21 00:00Z', 'UTC', 'e5000000-0000-4000-8000-000000000001', '2026-03-03 15:00Z', '2026-03-03 15:00Z');
insert into public.tasks (id, workspace_id, event_id, title, created_by, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000c1', 'e5000000-0000-4000-8000-0000000000aa', 'e5000000-0000-4000-8000-0000000000e1', 'Book room', 'e5000000-0000-4000-8000-000000000001', '2026-03-05 15:00Z', '2026-03-05 15:00Z');

-- Browsers can't reach the schema, its rows, or the recorder.
select ok(not has_schema_privilege('anon', 'ops', 'usage'), 'Anonymous visitors have no access to ops');
select ok(not has_schema_privilege('authenticated', 'ops', 'usage'), 'Signed-in people have no access to ops');
select ok(not has_table_privilege('authenticated', 'ops.workspace_funnel', 'select'), 'Signed-in people cannot read the funnel');
select ok(not has_function_privilege('authenticated', 'ops.record_workspace_activity(timestamptz)', 'execute'), 'Signed-in people cannot record activity');
select ok(has_table_privilege('service_role', 'ops.weekly_stats', 'select'), 'The service role can read weekly stats');
set local role service_role;
select lives_ok($$select ops.record_workspace_activity(now() + interval '1 day')$$, 'The service role can execute the activity recorder');
reset role;

-- Activation is the moment a workspace has an event, a to-do and a teammate.
select is((select activated_at from ops.workspace_funnel where workspace_id = 'e5000000-0000-4000-8000-0000000000aa'), '2026-03-05 15:00Z'::timestamptz, 'Activation is when the last of event, to-do and teammate arrived');
select is((select activated_at from ops.workspace_funnel where workspace_id = 'e5000000-0000-4000-8000-0000000000bb'), null, 'A workspace with no event, to-do or teammate is not activated');
select is((select (members, events, todos) from ops.workspace_funnel where workspace_id = 'e5000000-0000-4000-8000-0000000000aa')::text, '(2,1,1)', 'The funnel counts members, events and to-dos');

-- Activity: recording is idempotent and keeps a day after the row is edited again.
select ok(ops.record_workspace_activity('-infinity') > 0, 'Backfill records days from current timestamps');
select is(ops.record_workspace_activity('-infinity'), 0, 'Recording the same activity again adds nothing');
-- A removed to-do is deleted for good; the day it was added stays recorded.
insert into public.tasks (id, workspace_id, event_id, title, created_by, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000c2', 'e5000000-0000-4000-8000-0000000000aa', 'e5000000-0000-4000-8000-0000000000e1', 'Order pizza', 'e5000000-0000-4000-8000-000000000001', '2026-03-14 15:00Z', '2026-03-14 15:00Z');
select ops.record_workspace_activity('2026-03-14');
delete from public.tasks where id = 'e5000000-0000-4000-8000-0000000000c2';
select ops.record_workspace_activity('2026-03-14');
select is(
  (select array_agg(day order by day) from ops.workspace_daily_activity where workspace_id = 'e5000000-0000-4000-8000-0000000000aa' and day between '2026-03-09' and '2026-03-31'),
  array['2026-03-14']::date[],
  'A day stays recorded after the row behind it is deleted');

-- Weeks and cohorts.
select is(
  (select (new_workspaces, workspaces_activated, active_workspaces, events_created, todos_created) from ops.weekly_stats where week_starting = '2026-03-02')::text,
  '(2,1,2,1,1)', 'The week of March 2 shows two new workspaces, one activated, both active');
select is((select active_workspaces from ops.weekly_stats where week_starting = '2026-03-09'), 1::bigint, 'Only the team was active the week of March 9');
select is(
  (select (workspaces, returned_days_8_30, returned_days_31_90) from ops.workspace_retention where cohort_week = '2026-03-02')::text,
  '(2,1,0)', 'One of two workspaces came back in days 8 to 30');

-- Erasing a workspace erases its activity.
insert into public.workspaces (id, name, timezone, created_at, updated_at) values
 ('e5000000-0000-4000-8000-0000000000cc', 'Recent team', 'UTC', now() - interval '20 days', now());
insert into ops.workspace_daily_activity (day, workspace_id) values
 ((now() at time zone 'UTC')::date - 5, 'e5000000-0000-4000-8000-0000000000cc');
select ok(not exists (select 1 from ops.workspace_retention where returned_days_8_30 > eligible_days_8_30), 'Return counts include only mature day 8–30 cohorts');
select ok(not exists (select 1 from ops.workspace_retention where returned_days_31_90 > eligible_days_31_90), 'Return counts include only mature day 31–90 cohorts');

select is((select count(*) from information_schema.referential_constraints r
  join information_schema.table_constraints t on t.constraint_name = r.constraint_name
  where t.table_schema = 'ops' and t.table_name = 'workspace_daily_activity' and r.delete_rule = 'CASCADE'), 1::bigint,
  'Activity rows go with their workspace');

select * from finish();
rollback;
