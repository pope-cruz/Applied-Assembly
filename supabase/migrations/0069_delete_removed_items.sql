-- Deleting a removed to-do or run-of-show item for good.
--
-- Remove stays the first step and stays reversible: the item moves to Removed
-- items and can be restored. From there an organizer can delete it, which
-- drops the row. Only removed items can be deleted, so one slip never loses
-- anything.
--
-- A removed venue request is never added back (0067), and before this the
-- removed row itself was what said so. Deleting it leaves a dismissal in its
-- place, so the request still stays gone.

create table public.venue_request_dismissals (
  workspace_id uuid not null,
  event_id uuid not null,
  venue_id uuid not null,
  primary key (workspace_id, event_id, venue_id),
  foreign key (workspace_id, event_id) references public.events (workspace_id, id) on delete cascade,
  foreign key (workspace_id, venue_id) references public.venues (workspace_id, id) on delete cascade
);
alter table public.venue_request_dismissals enable row level security;
revoke all on table public.venue_request_dismissals from public, anon, authenticated;

create function public.tasks_skip_dismissed_request()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.venue_request_dismissals
    where workspace_id = new.workspace_id and event_id = new.event_id and venue_id = new.request_venue_id)
  then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function public.tasks_skip_dismissed_request() from public, anon, authenticated;

create trigger tasks_skip_dismissed_request before insert on public.tasks
  for each row when (new.request_venue_id is not null)
  execute procedure public.tasks_skip_dismissed_request();

create function public.delete_task(p_workspace_id uuid, p_task_id uuid, p_expected_version integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  current public.tasks;
  deleted public.tasks;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  select * into current from public.tasks where id = p_task_id and workspace_id = p_workspace_id;
  if current.id is null then
    perform public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  perform public.require_event_writable(p_workspace_id, current.event_id);
  delete from public.tasks
  where id = p_task_id and workspace_id = p_workspace_id
    and version = p_expected_version and removed_at is not null
  returning * into deleted;
  if deleted.id is null then
    perform public.raise_app_error('CONFLICT', 'This task changed. Reload the latest version.');
  end if;
  if deleted.request_venue_id is not null then
    insert into public.venue_request_dismissals (workspace_id, event_id, venue_id)
    values (deleted.workspace_id, deleted.event_id, deleted.request_venue_id)
    on conflict do nothing;
  end if;
  perform public.write_audit(p_workspace_id, 'delete_task', 'task', deleted.id,
    jsonb_build_object('eventId', deleted.event_id));
end;
$$;
revoke all on function public.delete_task(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.delete_task(uuid, uuid, integer) to authenticated;

create function public.delete_segment(p_workspace_id uuid, p_segment_id uuid, p_expected_version integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  current public.schedule_segments;
  deleted public.schedule_segments;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  select * into current from public.schedule_segments where id = p_segment_id and workspace_id = p_workspace_id;
  if current.id is null then
    perform public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  perform public.require_event_writable(p_workspace_id, current.event_id);
  delete from public.schedule_segments
  where id = p_segment_id and workspace_id = p_workspace_id
    and version = p_expected_version and removed_at is not null
  returning * into deleted;
  if deleted.id is null then
    perform public.raise_app_error('CONFLICT', 'This segment changed. Reload the latest version.');
  end if;
  perform public.write_audit(p_workspace_id, 'delete_segment', 'segment', deleted.id,
    jsonb_build_object('eventId', deleted.event_id));
end;
$$;
revoke all on function public.delete_segment(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.delete_segment(uuid, uuid, integer) to authenticated;
