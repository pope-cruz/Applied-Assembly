-- Deleting for good: only removed items, only organizers, and a deleted venue request stays gone.
begin;
select plan(11);

insert into auth.users (id, email) values
 ('c6900000-0000-4000-8000-000000000001', 'delete-owner@example.test'),
 ('c6900000-0000-4000-8000-000000000002', 'delete-member@example.test');
insert into public.workspaces (id, name, timezone) values
 ('c6900000-0000-4000-8000-0000000000aa', 'Delete test', 'UTC');
insert into public.memberships (id, workspace_id, user_id, role, email_normalized) values
 ('c6900000-0000-4000-8000-0000000000b1', 'c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-000000000001', 'owner', 'delete-owner@example.test'),
 ('c6900000-0000-4000-8000-0000000000b2', 'c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-000000000002', 'member', 'delete-member@example.test');
insert into public.events (id, workspace_id, title, starts_at, ends_at, timezone, lead_membership_id, created_by) values
 ('c6900000-0000-4000-8000-0000000000e1', 'c6900000-0000-4000-8000-0000000000aa', 'Delete event', now() + interval '60 days', now() + interval '60 days 2 hours', 'UTC', 'c6900000-0000-4000-8000-0000000000b1', 'c6900000-0000-4000-8000-000000000001');
insert into public.tasks (id, workspace_id, event_id, title, created_by) values
 ('c6900000-0000-4000-8000-0000000000c1', 'c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000e1', 'Order pizza', 'c6900000-0000-4000-8000-000000000001');
insert into public.schedule_segments (id, workspace_id, event_id, title, starts_at, ends_at) values
 ('c6900000-0000-4000-8000-0000000000d1', 'c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000e1', 'Doors', now() + interval '60 days', now() + interval '60 days 30 minutes');
insert into public.venues (id, workspace_id, name, venue_type, lead_time_days, created_by) values
 ('c6900000-0000-4000-8000-0000000000f1', 'c6900000-0000-4000-8000-0000000000aa', 'Kimmel 905', 'nyu_room', 14, 'c6900000-0000-4000-8000-000000000001');

set local role authenticated;

select set_config('request.jwt.claim.sub', 'c6900000-0000-4000-8000-000000000001', true);
select throws_ok($$select public.delete_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 1)$$, 'P0001', 'CONFLICT', 'A to-do still on the list cannot be deleted');
select throws_ok($$select public.delete_segment('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000d1', 1)$$, 'P0001', 'CONFLICT', 'A schedule item still on the schedule cannot be deleted');
select public.remove_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 1);
select public.remove_segment('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000d1', 1);

select set_config('request.jwt.claim.sub', 'c6900000-0000-4000-8000-000000000002', true);
select throws_ok($$select public.delete_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 2)$$, 'P0001', 'FORBIDDEN', 'Members cannot delete to-dos');
select throws_ok($$select public.delete_segment('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000d1', 2)$$, 'P0001', 'FORBIDDEN', 'Members cannot delete schedule items');

select set_config('request.jwt.claim.sub', 'c6900000-0000-4000-8000-000000000001', true);
select throws_ok($$select public.delete_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 1)$$, 'P0001', 'CONFLICT', 'A stale version is rejected');
select lives_ok($$select public.delete_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 2)$$, 'An organizer deletes a removed to-do');
select lives_ok($$select public.delete_segment('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000d1', 2)$$, 'An organizer deletes a removed schedule item');
select is(public.list_removed_tasks('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000e1'), '[]'::jsonb, 'A deleted to-do leaves Removed items');
select throws_ok($$select public.delete_task('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000c1', 2)$$, 'P0001', 'UNAVAILABLE', 'A deleted to-do is gone');

-- A venue request deleted for good is not added back when the event moves.
select public.set_event_venue('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000e1', 'c6900000-0000-4000-8000-0000000000f1', 1);
reset role;
select set_config('test.request', (select id::text from public.tasks where request_venue_id is not null), true);
set local role authenticated;
select public.remove_task('c6900000-0000-4000-8000-0000000000aa', current_setting('test.request')::uuid, 1);
select public.delete_task('c6900000-0000-4000-8000-0000000000aa', current_setting('test.request')::uuid, 2);
select public.update_event('c6900000-0000-4000-8000-0000000000aa', 'c6900000-0000-4000-8000-0000000000e1', 'Delete event', '', '',
  (now() + interval '61 days')::timestamptz, (now() + interval '61 days 2 hours')::timestamptz, 'UTC', 'c6900000-0000-4000-8000-0000000000b1', 'draft', 2);
reset role;
select is((select count(*)::int from public.tasks where event_id = 'c6900000-0000-4000-8000-0000000000e1'), 0, 'A deleted venue request is not added back');
select is((select count(*)::int from public.audit_entries where action in ('delete_task', 'delete_segment')), 3, 'Each delete is audited');

select * from finish();
rollback;
