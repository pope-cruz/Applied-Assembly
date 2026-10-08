-- To-dos can be shared by several teammates, and organizers put them in their own order.
--
-- People: task_people is the record of who a to-do is for, as schedule items
-- have schedule_segment_people (0020). tasks.assignee_membership_id stays as the
-- first person, so older readers (the planning contract, a task inserted by a
-- venue request) keep working; inserting a task with it set adds that person.
--
-- Order: position is the list order within an event. New to-dos take the next
-- value from a sequence, so they land at the bottom. Reordering only swaps
-- positions among the moved to-dos and never bumps their version, so it can't
-- collide with someone typing in a row.

create table public.task_people (
  workspace_id uuid not null,
  task_id uuid not null,
  membership_id uuid not null,
  primary key (workspace_id, task_id, membership_id),
  foreign key (workspace_id, task_id) references public.tasks (workspace_id, id) on delete cascade,
  foreign key (workspace_id, membership_id) references public.memberships (workspace_id, id)
);
create index task_people_member_idx on public.task_people (workspace_id, membership_id, task_id);

insert into public.task_people (workspace_id, task_id, membership_id)
select workspace_id, id, assignee_membership_id from public.tasks where assignee_membership_id is not null;

alter table public.task_people enable row level security;
revoke all on table public.task_people from public, anon, authenticated;

create function public.tasks_seed_people()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.task_people (workspace_id, task_id, membership_id)
  values (new.workspace_id, new.id, new.assignee_membership_id)
  on conflict do nothing;
  return null;
end;
$$;
revoke all on function public.tasks_seed_people() from public, anon, authenticated;

create trigger tasks_seed_people after insert on public.tasks
  for each row when (new.assignee_membership_id is not null)
  execute procedure public.tasks_seed_people();

-- Existing lists keep the order they showed before: by date, then as added.
create sequence public.tasks_position_seq as bigint;
alter table public.tasks add column position bigint;
update public.tasks t set position = ordered.n
from (
  select id, row_number() over (order by due_date nulls last, created_at, id) as n from public.tasks
) ordered
where ordered.id = t.id;
select setval('public.tasks_position_seq', greatest((select max(position) from public.tasks), 0) + 1, false);
alter table public.tasks alter column position set default nextval('public.tasks_position_seq');
alter table public.tasks alter column position set not null;
alter sequence public.tasks_position_seq owned by public.tasks.position;
create index tasks_event_position_idx on public.tasks (workspace_id, event_id, position);

create or replace function public.task_to_json(p_task public.tasks)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ev public.events;
  assignee_name text;
  assignee_removed boolean;
  people jsonb;
begin
  select * into ev from public.events where id = p_task.event_id;
  if p_task.assignee_membership_id is not null then
    select pr.display_name, m.removed_at is not null
    into assignee_name, assignee_removed
    from public.memberships m
    join public.profiles pr on pr.user_id = m.user_id
    where m.id = p_task.assignee_membership_id;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'name', pr.display_name, 'former', m.removed_at is not null
  ) order by pr.display_name, m.id), '[]'::jsonb)
  into people
  from public.task_people tp
  join public.memberships m on m.id = tp.membership_id
  join public.profiles pr on pr.user_id = m.user_id
  where tp.workspace_id = p_task.workspace_id and tp.task_id = p_task.id;
  return jsonb_build_object(
    'id', p_task.id,
    'workspaceId', p_task.workspace_id,
    'eventId', p_task.event_id,
    'eventTitle', ev.title,
    'eventStatus', ev.status,
    'eventArchived', ev.archived_at is not null,
    'title', p_task.title,
    'notes', p_task.notes,
    'assigneeMembershipId', p_task.assignee_membership_id,
    'assigneeName', assignee_name,
    'assigneeFormer', coalesce(assignee_removed, false),
    'people', people,
    'position', p_task.position,
    'dueDate', p_task.due_date,
    'status', p_task.status,
    'removedAt', p_task.removed_at,
    'version', p_task.version,
    'overdue', public.task_overdue(p_task, ev)
  );
end;
$$;
revoke execute on function public.task_to_json(public.tasks) from public, anon, authenticated;

-- Whether a to-do is for a given teammate, and whether anyone active holds it.
create function public.task_has_person(p_task_id uuid, p_membership_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.task_people where task_id = p_task_id and membership_id = p_membership_id);
$$;
revoke all on function public.task_has_person(uuid, uuid) from public, anon, authenticated;

create function public.task_unassigned(p_task_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.task_people tp join public.memberships m on m.id = tp.membership_id
    where tp.task_id = p_task_id and m.removed_at is null
  );
$$;
revoke all on function public.task_unassigned(uuid) from public, anon, authenticated;

create function public.save_task_people(
  p_workspace_id uuid,
  p_event_id uuid,
  p_task_id uuid,
  p_title text,
  p_notes text,
  p_person_ids uuid[],
  p_due_date date,
  p_status public.task_status,
  p_expected_version integer,
  p_request_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
  ev public.events;
  existing jsonb;
  saved public.tasks;
  person_id uuid;
  person_ids uuid[];
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
  ev := public.require_event_writable(p_workspace_id, p_event_id);

  if p_task_id is null then
    existing := public.peek_request('save_task', p_request_key);
    if existing is not null then
      return existing;
    end if;
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 1 or char_length(trim(p_title)) > 200 then
    perform public.raise_app_error('VALIDATION', 'Enter a task title up to 200 characters.', jsonb_build_object('title', 'Enter a title up to 200 characters.'));
  end if;
  if char_length(coalesce(p_notes, '')) > 2000 then
    perform public.raise_app_error('VALIDATION', 'Notes must be 2,000 characters or fewer.', jsonb_build_object('notes', 'Use 2,000 characters or fewer.'));
  end if;
  if array_position(p_person_ids, null) is not null then
    perform public.raise_app_error('VALIDATION', 'Choose valid people.');
  end if;
  -- Keep the order given: the first person is the one older readers see.
  select coalesce(array_agg(id order by first_at), '{}'::uuid[]) into person_ids
  from (
    select id, min(n) as first_at
    from unnest(coalesce(p_person_ids, '{}'::uuid[])) with ordinality as picked(id, n)
    group by id
  ) selected;
  if cardinality(person_ids) > 20 then
    perform public.raise_app_error('VALIDATION', 'A to-do can have up to 20 people.');
  end if;
  foreach person_id in array person_ids loop
    -- A removed teammate may stay on an existing to-do, but is never added.
    if p_task_id is null or not exists (
      select 1 from public.task_people
      where workspace_id = p_workspace_id and task_id = p_task_id and membership_id = person_id
    ) then
      perform public.assert_active_lead(p_workspace_id, person_id);
    end if;
  end loop;

  if p_task_id is null then
    insert into public.tasks (
      workspace_id, event_id, title, notes, assignee_membership_id, due_date, status, created_by
    ) values (
      p_workspace_id, p_event_id, trim(p_title), coalesce(p_notes, ''), person_ids[1], p_due_date, coalesce(p_status, 'todo'), actor.user_id
    ) returning * into saved;
  else
    update public.tasks
    set
      title = trim(p_title),
      notes = coalesce(p_notes, ''),
      assignee_membership_id = person_ids[1],
      due_date = p_due_date,
      status = p_status,
      version = version + 1
    where id = p_task_id
      and workspace_id = p_workspace_id
      and event_id = p_event_id
      and version = p_expected_version
      and removed_at is null
    returning * into saved;
    if saved.id is null then
      perform public.raise_app_error('CONFLICT', 'This task changed. Reload the latest version.');
    end if;
  end if;
  delete from public.task_people
  where workspace_id = p_workspace_id and task_id = saved.id and membership_id <> all(person_ids);
  insert into public.task_people (workspace_id, task_id, membership_id)
  select p_workspace_id, saved.id, unnest(person_ids)
  on conflict do nothing;

  if p_task_id is null then
    return public.remember_request('save_task', p_request_key, public.task_to_json(saved));
  end if;
  return public.task_to_json(saved);
end;
$$;
revoke all on function public.save_task_people(uuid, uuid, uuid, text, text, uuid[], date, public.task_status, integer, text) from public, anon, authenticated;
grant execute on function public.save_task_people(uuid, uuid, uuid, text, text, uuid[], date, public.task_status, integer, text) to authenticated;

-- The single-person form, for older clients: one person or nobody.
create or replace function public.save_task(
  p_workspace_id uuid,
  p_event_id uuid,
  p_task_id uuid,
  p_title text,
  p_notes text,
  p_assignee_membership_id uuid,
  p_due_date date,
  p_status public.task_status,
  p_expected_version integer,
  p_request_key text
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.save_task_people(
    p_workspace_id, p_event_id, p_task_id, p_title, p_notes,
    case when p_assignee_membership_id is null then '{}'::uuid[] else array[p_assignee_membership_id] end,
    p_due_date, p_status, p_expected_version, p_request_key
  );
$$;

-- Swap positions among the given to-dos so they read in the given order.
-- Every id must be a live to-do in the event; the others keep their places.
create function public.reorder_tasks(p_workspace_id uuid, p_event_id uuid, p_task_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_count integer;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  perform public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
  perform public.require_event_writable(p_workspace_id, p_event_id);
  if p_task_ids is null or cardinality(p_task_ids) = 0 or array_position(p_task_ids, null) is not null
    or cardinality(p_task_ids) <> (select count(distinct id) from unnest(p_task_ids) as picked(id)) then
    perform public.raise_app_error('VALIDATION', 'Choose to-dos to reorder.');
  end if;
  select count(*) into found_count from public.tasks
  where workspace_id = p_workspace_id and event_id = p_event_id and removed_at is null and id = any(p_task_ids);
  if found_count <> cardinality(p_task_ids) then
    perform public.raise_app_error('CONFLICT', 'This list changed. Reload the latest version.');
  end if;
  update public.tasks t set position = slots.position
  from (
    select picked.id, slot.position
    from unnest(p_task_ids) with ordinality as picked(id, n)
    join (
      select position, row_number() over (order by position) as n
      from public.tasks where workspace_id = p_workspace_id and id = any(p_task_ids)
    ) slot on slot.n = picked.n
  ) slots
  where t.id = slots.id and t.workspace_id = p_workspace_id;
  perform public.write_audit(p_workspace_id, 'reorder_tasks', 'event', p_event_id,
    jsonb_build_object('count', cardinality(p_task_ids)));
end;
$$;
revoke all on function public.reorder_tasks(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.reorder_tasks(uuid, uuid, uuid[]) to authenticated;

-- Anyone a to-do is for can check it off.
create or replace function public.set_task_status(
  p_workspace_id uuid,
  p_task_id uuid,
  p_status public.task_status,
  p_expected_version integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
  ev public.events;
  current public.tasks;
  saved public.tasks;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer', 'member']::public.member_role[]);
  select * into current from public.tasks where id = p_task_id and workspace_id = p_workspace_id;
  if current.id is null or current.removed_at is not null then
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  select * into ev from public.events where id = current.event_id;
  if ev.archived_at is not null then
    perform public.raise_app_error('FORBIDDEN', 'Restore this event before editing it.');
  end if;
  if actor.role = 'member' and not public.task_has_person(current.id, actor.id) then
    perform public.raise_app_error('FORBIDDEN', 'You can only update tasks assigned to you.');
  end if;

  update public.tasks
  set status = p_status, version = version + 1
  where id = p_task_id
    and version = p_expected_version
    and removed_at is null
  returning * into saved;
  if saved.id is null then
    perform public.raise_app_error('CONFLICT', 'This task changed. Reload the latest version.');
  end if;
  return public.task_to_json(saved);
end;
$$;

-- The event list reads in the organizers' order; done to-dos go last.
create or replace function public.list_event_tasks(
  p_workspace_id uuid,
  p_event_id uuid,
  p_status text,
  p_assignee text,
  p_page integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
  page integer;
  total integer;
  rows jsonb;
begin
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer', 'member']::public.member_role[]);
  if not exists (select 1 from public.events where id = p_event_id and workspace_id = p_workspace_id) then
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  page := greatest(coalesce(p_page, 1), 1);

  select count(*) into total
  from public.tasks t
  where t.workspace_id = p_workspace_id
    and t.event_id = p_event_id
    and t.removed_at is null
    and (p_status is null or p_status = 'all' or (p_status = 'open' and t.status <> 'done') or (p_status = 'done' and t.status = 'done'))
    and (
      p_assignee is null or p_assignee = 'anyone'
      or (p_assignee = 'me' and public.task_has_person(t.id, actor.id))
      or (p_assignee = 'unassigned' and public.task_unassigned(t.id))
      or (p_assignee ~* '^[0-9a-f-]{36}$' and public.task_has_person(t.id, p_assignee::uuid))
    );

  select coalesce(jsonb_agg(public.task_to_json(x.task_record) order by x.done, x.position, x.id), '[]'::jsonb)
  into rows
  from (
    select t as task_record, t.id, t.position, t.status = 'done' as done
    from public.tasks t
    where t.workspace_id = p_workspace_id
      and t.event_id = p_event_id
      and t.removed_at is null
      and (p_status is null or p_status = 'all' or (p_status = 'open' and t.status <> 'done') or (p_status = 'done' and t.status = 'done'))
      and (
        p_assignee is null or p_assignee = 'anyone'
        or (p_assignee = 'me' and public.task_has_person(t.id, actor.id))
        or (p_assignee = 'unassigned' and public.task_unassigned(t.id))
        or (p_assignee ~* '^[0-9a-f-]{36}$' and public.task_has_person(t.id, p_assignee::uuid))
      )
    order by t.status = 'done', t.position, t.id
    offset (page - 1) * 50
    limit 50
  ) x;

  return jsonb_build_object('rows', rows, 'total', total, 'page', page);
end;
$$;

-- Across events, to-dos still read by date: overdue first.
create or replace function public.list_workspace_tasks(
  p_workspace_id uuid,
  p_status text,
  p_assignee text,
  p_include_closed boolean,
  p_page integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
  page integer;
  total integer;
  rows jsonb;
begin
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer', 'member']::public.member_role[]);
  page := greatest(coalesce(p_page, 1), 1);

  select count(*) into total
  from public.tasks t
  join public.events e on e.id = t.event_id
  where t.workspace_id = p_workspace_id
    and t.removed_at is null
    and (coalesce(p_include_closed, false) or (e.archived_at is null and e.status not in ('completed', 'canceled')))
    and (p_status is null or p_status = 'all' or (p_status = 'open' and t.status <> 'done') or (p_status = 'done' and t.status = 'done'))
    and (
      p_assignee is null or p_assignee = 'anyone'
      or (p_assignee = 'me' and public.task_has_person(t.id, actor.id))
      or (p_assignee = 'unassigned' and public.task_unassigned(t.id))
      or (p_assignee ~* '^[0-9a-f-]{36}$' and public.task_has_person(t.id, p_assignee::uuid))
    );

  select coalesce(jsonb_agg(public.task_to_json(x.task_record) order by x.sort_key, x.due_date nulls last, x.position, x.id), '[]'::jsonb)
  into rows
  from (
    select t as task_record, t.*,
      case
        when t.status = 'done' then 3
        when public.task_overdue(t, e) then 0
        when t.due_date is not null then 1
        else 2
      end as sort_key
    from public.tasks t
    join public.events e on e.id = t.event_id
    where t.workspace_id = p_workspace_id
      and t.removed_at is null
      and (coalesce(p_include_closed, false) or (e.archived_at is null and e.status not in ('completed', 'canceled')))
      and (p_status is null or p_status = 'all' or (p_status = 'open' and t.status <> 'done') or (p_status = 'done' and t.status = 'done'))
      and (
        p_assignee is null or p_assignee = 'anyone'
        or (p_assignee = 'me' and public.task_has_person(t.id, actor.id))
        or (p_assignee = 'unassigned' and public.task_unassigned(t.id))
        or (p_assignee ~* '^[0-9a-f-]{36}$' and public.task_has_person(t.id, p_assignee::uuid))
      )
    order by sort_key, t.due_date nulls last, t.position, t.id
    offset (page - 1) * 50
    limit 50
  ) x;

  return jsonb_build_object('rows', rows, 'total', total, 'page', page);
end;
$$;
