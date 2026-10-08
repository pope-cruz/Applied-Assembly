begin;
select plan(17);

insert into auth.users (id, email) values
  ('f7000000-0000-4000-8000-000000000001', 'people-owner@example.test'),
  ('f7000000-0000-4000-8000-000000000002', 'people-ana@example.test'),
  ('f7000000-0000-4000-8000-000000000003', 'people-ben@example.test'),
  ('f7000000-0000-4000-8000-000000000004', 'people-cal@example.test');
insert into public.workspaces (id, name, timezone) values ('f7000000-0000-4000-8000-0000000000aa', 'People', 'UTC');
insert into public.memberships (id, workspace_id, user_id, role, email_normalized, removed_at) values
  ('f7000000-0000-4000-8000-0000000000b1', 'f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-000000000001', 'owner', 'people-owner@example.test', null),
  ('f7000000-0000-4000-8000-0000000000b2', 'f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-000000000002', 'member', 'people-ana@example.test', null),
  ('f7000000-0000-4000-8000-0000000000b3', 'f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-000000000003', 'member', 'people-ben@example.test', null),
  ('f7000000-0000-4000-8000-0000000000b4', 'f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-000000000004', 'member', 'people-cal@example.test', now());
insert into public.events (id, workspace_id, title, starts_at, ends_at, timezone, created_by) values
  ('f7000000-0000-4000-8000-0000000000e1', 'f7000000-0000-4000-8000-0000000000aa', 'Mixer', now() + interval '5 days', now() + interval '6 days', 'UTC', 'f7000000-0000-4000-8000-000000000001');
-- A to-do inserted the old way, with one person on the task row.
insert into public.tasks (id, workspace_id, event_id, title, assignee_membership_id, created_by) values
  ('f7000000-0000-4000-8000-0000000000c0', 'f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'Old way', 'f7000000-0000-4000-8000-0000000000b3', 'f7000000-0000-4000-8000-000000000001');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f7000000-0000-4000-8000-000000000001', true);

select is(public.list_event_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'all', 'anyone', 1)->'rows'->0->'people'->0->>'id',
  'f7000000-0000-4000-8000-0000000000b3', 'A to-do inserted with one person lists that person');

create temporary table saved_task as
select public.save_task_people('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', null, 'Print badges', '',
  array['f7000000-0000-4000-8000-0000000000b3', 'f7000000-0000-4000-8000-0000000000b2', 'f7000000-0000-4000-8000-0000000000b3']::uuid[],
  null, 'todo', 1, 'people-test-badges') as task;
select is(jsonb_array_length((select task from saved_task)->'people'), 2, 'A to-do holds several people, once each');
select is((select task->>'assigneeMembershipId' from saved_task), 'f7000000-0000-4000-8000-0000000000b3', 'The first person picked is the one older readers see');
select throws_ok($$select public.save_task_people('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', null, 'Nope', '',
  array['f7000000-0000-4000-8000-0000000000b4']::uuid[], null, 'todo', 1, 'people-test-former')$$, 'P0001', 'VALIDATION', 'A removed teammate is never added');
select throws_ok($$select public.save_task_people('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', null, 'Nope', '',
  array[null]::uuid[], null, 'todo', 1, 'people-test-null')$$, 'P0001', 'VALIDATION', 'People must be real ids');

-- Each person can check it off, and each sees it as theirs.
select set_config('request.jwt.claim.sub', 'f7000000-0000-4000-8000-000000000002', true);
select is(jsonb_array_length(public.list_event_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'all', 'me', 1)->'rows'), 1, 'Mine shows a shared to-do to its second person');
select is(public.set_task_status('f7000000-0000-4000-8000-0000000000aa', ((select task from saved_task)->>'id')::uuid, 'done', 1)->>'status', 'done', 'The second person can check a shared to-do off');
select throws_ok($$select public.set_task_status('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000c0', 'done', 1)$$,
  'P0001', 'FORBIDDEN', 'Someone not on a to-do still can''t check it off');
select is(jsonb_array_length(public.list_workspace_tasks('f7000000-0000-4000-8000-0000000000aa', 'all', 'me', false, 1)->'rows'), 1, 'Home lists shared to-dos for each person');

-- The owner drops one person and keeps the other.
select set_config('request.jwt.claim.sub', 'f7000000-0000-4000-8000-000000000001', true);
select is(jsonb_array_length(public.save_task_people('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', ((select task from saved_task)->>'id')::uuid,
  'Print badges', '', array['f7000000-0000-4000-8000-0000000000b2']::uuid[], null, 'done', 2, null)->'people'), 1, 'Saving fewer people drops the others');
select is(jsonb_array_length(public.list_event_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'all', 'f7000000-0000-4000-8000-0000000000b3', 1)->'rows'), 1, 'Filtering by a person finds only their to-dos');
create temporary table single_task as
select public.save_task('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', null, 'Single form', '', null, null, 'todo', 1, 'people-test-single') as task;
select is((select task->'people' from single_task), '[]'::jsonb, 'The single-person save still works');

-- Order: new to-dos go last; reordering swaps only the given ones.
create temporary table ordered as
select array_agg((row->>'id')::uuid order by n) as ids
from jsonb_array_elements(public.list_event_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'open', 'anyone', 1)->'rows') with ordinality as r(row, n);
select is((select ids[2] from ordered), (select (task->>'id')::uuid from single_task), 'A new to-do lands at the bottom');
select lives_ok($$select public.reorder_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', array[(select ids[2] from ordered), (select ids[1] from ordered)])$$,
  'An organizer reorders to-dos');
select is(public.list_event_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', 'open', 'anyone', 1)->'rows'->0->>'title', 'Single form', 'The list reads in the new order');
select throws_ok($$select public.reorder_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', array[(select ids[1] from ordered), gen_random_uuid()])$$,
  'P0001', 'CONFLICT', 'Reordering a to-do that isn''t in the event fails');
select set_config('request.jwt.claim.sub', 'f7000000-0000-4000-8000-000000000002', true);
select throws_ok($$select public.reorder_tasks('f7000000-0000-4000-8000-0000000000aa', 'f7000000-0000-4000-8000-0000000000e1', (select ids from ordered))$$,
  'P0001', 'FORBIDDEN', 'Members can''t reorder');

reset role;
select * from finish();
rollback;
