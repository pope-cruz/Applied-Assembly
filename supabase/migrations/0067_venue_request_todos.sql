-- A venue's booking deadline is an ordinary to-do.
--
-- Linking a venue that needs notice (lead time > 0) to an upcoming event adds
-- one to-do, "Request <venue>", due on the event's local day minus the lead
-- time and assigned to the event lead. It then shows on Home, under Mine, and
-- as overdue like any other to-do, and organizers edit, check off, or remove
-- it the usual way. The to-do follows the event: moving the event or changing
-- the venue's lead time moves an open request's date, and switching to another
-- venue deletes an open request for the old one (a done one stays as history).
-- A request someone removed is not added back.

alter table public.tasks add column request_venue_id uuid;
alter table public.tasks add constraint tasks_request_venue_fk
  foreign key (workspace_id, request_venue_id) references public.venues (workspace_id, id);
create index tasks_request_venue_idx on public.tasks (workspace_id, event_id, request_venue_id)
  where request_venue_id is not null;

create function public.sync_venue_request_task(p_event_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ev public.events;
  venue public.venues;
  due date;
  lead uuid;
begin
  select * into ev from public.events where id = p_event_id;
  if ev.id is null then return; end if;

  delete from public.tasks
  where workspace_id = ev.workspace_id and event_id = ev.id
    and request_venue_id is not null and request_venue_id is distinct from ev.venue_id
    and status = 'todo';

  if ev.venue_id is null then return; end if;
  select * into venue from public.venues where workspace_id = ev.workspace_id and id = ev.venue_id;
  if venue.lead_time_days = 0 then return; end if;
  due := (ev.starts_at at time zone ev.timezone)::date - venue.lead_time_days;

  update public.tasks set due_date = due, version = version + 1
  where workspace_id = ev.workspace_id and event_id = ev.id and request_venue_id = venue.id
    and status = 'todo' and removed_at is null and due_date is distinct from due;

  -- Past, completed, canceled, or archived events don't need a new request.
  if ev.ends_at <= now() or ev.status in ('completed', 'canceled') or ev.archived_at is not null
    or exists (select 1 from public.tasks where workspace_id = ev.workspace_id
      and event_id = ev.id and request_venue_id = venue.id)
  then
    return;
  end if;
  select m.id into lead from public.memberships m
  where m.workspace_id = ev.workspace_id and m.id = ev.lead_membership_id and m.removed_at is null;
  insert into public.tasks (workspace_id, event_id, title, notes, assignee_membership_id,
    due_date, created_by, request_venue_id)
  values (ev.workspace_id, ev.id, left('Request ' || venue.name, 200),
    left(concat_ws(E'\n',
      format('%s needs %s days’ notice.', venue.name, venue.lead_time_days),
      nullif(venue.booking_contact, ''),
      nullif(venue.booking_link, '')), 2000),
    lead, due, coalesce(auth.uid(), ev.created_by), venue.id);
end;
$$;
revoke all on function public.sync_venue_request_task(uuid) from public, anon, authenticated;

create function public.events_sync_venue_request()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.sync_venue_request_task(new.id);
  return null;
end;
$$;
revoke all on function public.events_sync_venue_request() from public, anon, authenticated;

create trigger events_venue_request_insert after insert on public.events
  for each row when (new.venue_id is not null)
  execute procedure public.events_sync_venue_request();
create trigger events_venue_request_update after update of venue_id, starts_at, timezone on public.events
  for each row when (old.venue_id is distinct from new.venue_id
    or old.starts_at is distinct from new.starts_at or old.timezone is distinct from new.timezone)
  execute procedure public.events_sync_venue_request();

create function public.venues_sync_request_tasks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare ev_id uuid;
begin
  for ev_id in select id from public.events
    where workspace_id = new.workspace_id and venue_id = new.id and ends_at > now()
  loop
    perform public.sync_venue_request_task(ev_id);
  end loop;
  return null;
end;
$$;
revoke all on function public.venues_sync_request_tasks() from public, anon, authenticated;

create trigger venues_request_lead_time after update of lead_time_days on public.venues
  for each row when (old.lead_time_days is distinct from new.lead_time_days)
  execute procedure public.venues_sync_request_tasks();

-- Duplicating an event keeps its venue (while it is active), so the copy gets
-- its own request dated from the new start. The source's request isn't copied.
create or replace function public.duplicate_event(
  p_workspace_id uuid, p_source_event_id uuid, p_title text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_timezone text, p_request_key text
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor public.memberships;
  source public.events;
  existing jsonb;
  created public.events;
  delta interval;
  seg public.schedule_segments;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
  existing := public.peek_request('duplicate_event', p_request_key);
  if existing is not null then return existing; end if;
  select * into source from public.events where id = p_source_event_id and workspace_id = p_workspace_id;
  if source.id is null then perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.'); end if;
  perform public.validate_event_inputs(p_title, source.description, source.location, p_starts_at, p_ends_at, p_timezone, 'draft');
  delta := p_starts_at - source.starts_at;
  insert into public.events (
    workspace_id, title, description, location, starts_at, ends_at, timezone,
    lead_membership_id, status, created_by, team_briefing, venue_id
  ) values (
    p_workspace_id, trim(p_title), source.description, source.location, p_starts_at, p_ends_at,
    p_timezone, null, 'draft', actor.user_id, source.team_briefing,
    (select v.id from public.venues v where v.workspace_id = p_workspace_id
      and v.id = source.venue_id and v.removed_at is null)
  ) returning * into created;
  insert into public.tasks (workspace_id, event_id, title, notes, assignee_membership_id, due_date, status, created_by)
  select workspace_id, created.id, title, notes, null, null, 'todo', actor.user_id
  from public.tasks where event_id = source.id and removed_at is null and request_venue_id is null;
  for seg in select * from public.schedule_segments
    where event_id = source.id and removed_at is null order by starts_at, ends_at, created_at, id
  loop
    insert into public.schedule_segments (workspace_id, event_id, title, starts_at, ends_at, instructions)
    values (p_workspace_id, created.id, seg.title, seg.starts_at + delta, seg.ends_at + delta, seg.instructions);
  end loop;
  return public.remember_request('duplicate_event', p_request_key, public.event_to_json(created));
end;
$$;
