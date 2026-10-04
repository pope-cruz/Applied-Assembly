begin;
select plan(14);

insert into auth.users (id, email) values
  ('f6600000-0000-4000-8000-000000000001', 'profile-owner@example.test'),
  ('f6600000-0000-4000-8000-000000000002', 'profile-teammate@example.test'),
  ('f6600000-0000-4000-8000-000000000003', 'profile-outsider@example.test'),
  ('f6600000-0000-4000-8000-000000000004', 'profile-former@example.test');
insert into public.workspaces (id, name, timezone) values
  ('f6600000-0000-4000-8000-0000000000aa', 'Profiles', 'UTC'),
  ('f6600000-0000-4000-8000-0000000000bb', 'Elsewhere', 'UTC');
insert into public.memberships (workspace_id, user_id, role, email_normalized, removed_at) values
  ('f6600000-0000-4000-8000-0000000000aa', 'f6600000-0000-4000-8000-000000000001', 'owner', 'profile-owner@example.test', null),
  ('f6600000-0000-4000-8000-0000000000aa', 'f6600000-0000-4000-8000-000000000002', 'member', 'profile-teammate@example.test', null),
  ('f6600000-0000-4000-8000-0000000000bb', 'f6600000-0000-4000-8000-000000000003', 'owner', 'profile-outsider@example.test', null),
  ('f6600000-0000-4000-8000-0000000000aa', 'f6600000-0000-4000-8000-000000000004', 'member', 'profile-former@example.test', now());

select is((select public from storage.buckets where id = 'avatars'), false, 'The avatars bucket is private');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f6600000-0000-4000-8000-000000000001', true);

select is(public.get_my_profile()->>'email', 'profile-owner@example.test', 'A person reads their own profile');
select is(public.update_my_profile('  Sam Rivera  ', null, (public.get_my_profile()->>'version')::int)->>'displayName',
  'Sam Rivera', 'A person renames themselves; spaces are trimmed');
select is(public.get_workspace('f6600000-0000-4000-8000-0000000000aa')->>'displayName', 'Sam Rivera',
  'The new name shows in the workspace');
select throws_ok($$select public.update_my_profile('Sam', null, 1)$$, 'P0001', 'CONFLICT', 'A stale version is rejected');
select throws_ok($$select public.update_my_profile('   ', null, (public.get_my_profile()->>'version')::int)$$,
  'P0001', 'VALIDATION', 'A blank name is rejected');
select is(public.update_my_profile('Sam Rivera', 'f6600000-0000-4000-8000-000000000001/f6600000-0000-4000-8000-0000000000c1.jpg',
  (public.get_my_profile()->>'version')::int)->>'avatarPath',
  'f6600000-0000-4000-8000-000000000001/f6600000-0000-4000-8000-0000000000c1.jpg', 'A person sets a photo from their own folder');
select throws_ok($$select public.update_my_profile('Sam Rivera', 'f6600000-0000-4000-8000-000000000002/f6600000-0000-4000-8000-0000000000c1.jpg',
  (public.get_my_profile()->>'version')::int)$$, 'P0001', 'VALIDATION', 'A photo from someone else''s folder is rejected');
select ok(public.update_my_profile('Sam Rivera', null, (public.get_my_profile()->>'version')::int)->'avatarPath' = 'null'::jsonb,
  'Removing the photo clears it');

-- Storage access: owners write their own folder; teammates read.
select ok(public.avatar_access('f6600000-0000-4000-8000-000000000001/f6600000-0000-4000-8000-0000000000c2.jpg', true),
  'A person uploads to their own folder');
select ok(not public.avatar_access('f6600000-0000-4000-8000-000000000002/f6600000-0000-4000-8000-0000000000c2.jpg', true),
  'Nobody uploads to someone else''s folder');
select ok(public.avatar_access('f6600000-0000-4000-8000-000000000002/f6600000-0000-4000-8000-0000000000c2.jpg', false),
  'A teammate''s photo is readable');
select ok(not public.avatar_access('f6600000-0000-4000-8000-000000000003/f6600000-0000-4000-8000-0000000000c2.jpg', false),
  'A photo from outside your workspaces is not readable');
select ok(not public.avatar_access('f6600000-0000-4000-8000-000000000004/f6600000-0000-4000-8000-0000000000c2.jpg', false),
  'A removed member''s photo is not readable');

select * from finish();
rollback;
