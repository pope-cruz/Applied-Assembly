-- Self-service membership: everyone reads the team, non-owners can leave, anyone can rename themselves,
-- and only the invited account can decline an invitation, which the owner then sees.
begin;
select plan(23);

insert into auth.users (id, email) values
 ('d4000000-0000-4000-8000-000000000001', 'share-owner@example.test'),
 ('d4000000-0000-4000-8000-000000000002', 'share-organizer@example.test'),
 ('d4000000-0000-4000-8000-000000000003', 'share-member@example.test'),
 ('d4000000-0000-4000-8000-000000000004', 'share-invitee@example.test'),
 ('d4000000-0000-4000-8000-000000000005', 'share-other@example.test');
insert into public.workspaces (id, name, timezone) values
 ('d4000000-0000-4000-8000-0000000000aa', 'Sharing test', 'UTC');
insert into public.memberships (id, workspace_id, user_id, role, email_normalized) values
 ('d4000000-0000-4000-8000-0000000000b1', 'd4000000-0000-4000-8000-0000000000aa', 'd4000000-0000-4000-8000-000000000001', 'owner', 'share-owner@example.test'),
 ('d4000000-0000-4000-8000-0000000000b2', 'd4000000-0000-4000-8000-0000000000aa', 'd4000000-0000-4000-8000-000000000002', 'organizer', 'share-organizer@example.test'),
 ('d4000000-0000-4000-8000-0000000000b3', 'd4000000-0000-4000-8000-0000000000aa', 'd4000000-0000-4000-8000-000000000003', 'member', 'share-member@example.test');
insert into public.events (id, workspace_id, title, starts_at, ends_at, timezone, created_by) values
 ('d4000000-0000-4000-8000-0000000000e1', 'd4000000-0000-4000-8000-0000000000aa', 'Sharing event', now() + interval '1 day', now() + interval '1 day 2 hours', 'UTC', 'd4000000-0000-4000-8000-000000000001');
insert into public.tasks (id, workspace_id, event_id, title, assignee_membership_id, created_by) values
 ('d4000000-0000-4000-8000-0000000000c1', 'd4000000-0000-4000-8000-0000000000aa', 'd4000000-0000-4000-8000-0000000000e1', 'Bring banner', 'd4000000-0000-4000-8000-0000000000b3', 'd4000000-0000-4000-8000-000000000001');

set local role authenticated;

-- A member reads the team's names and roles, but not emails or invitations.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000003', true);
select is(jsonb_array_length(public.list_team('d4000000-0000-4000-8000-0000000000aa')->'members'), 3, 'Member sees every active teammate');
select is((select count(*)::int from jsonb_array_elements(public.list_team('d4000000-0000-4000-8000-0000000000aa')->'members') m where m->>'email' is not null), 0, 'Member does not see teammate emails');

-- Display names: trimmed, bounded, and shared across workspaces.
select is(public.update_display_name('  Sam Rivera  ')->>'displayName', 'Sam Rivera', 'A person can rename themselves; the name is trimmed');
reset role;
select is((select display_name from public.profiles where user_id = 'd4000000-0000-4000-8000-000000000003'), 'Sam Rivera', 'The new name is stored on the profile');
set local role authenticated;
select is((select m->>'displayName' from jsonb_array_elements(public.list_team('d4000000-0000-4000-8000-0000000000aa')->'members') m where m->>'id' = 'd4000000-0000-4000-8000-0000000000b3'), 'Sam Rivera', 'Teammates see the new name');
select throws_ok($$select public.update_display_name('   ')$$, 'P0001', 'VALIDATION', 'A blank name is rejected');
select throws_ok($$select public.update_display_name(repeat('x', 81))$$, 'P0001', 'VALIDATION', 'A name over 80 characters is rejected');

-- The owner cannot leave without transferring ownership.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000001', true);
select throws_ok($$select public.leave_workspace('d4000000-0000-4000-8000-0000000000aa')$$, 'P0001', 'FORBIDDEN', 'Owner must transfer ownership before leaving');

-- An outsider cannot "leave" a workspace they don't belong to.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000005', true);
select throws_ok($$select public.leave_workspace('d4000000-0000-4000-8000-0000000000aa')$$, 'P0001', 'UNAVAILABLE', 'An outsider cannot leave a workspace');

-- A member leaves: access ends at once, and their assignment stays in history.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000003', true);
select is(public.leave_workspace('d4000000-0000-4000-8000-0000000000aa')->>'left', 'true', 'Member can leave');
select throws_ok($$select public.get_workspace('d4000000-0000-4000-8000-0000000000aa')$$, 'P0001', 'UNAVAILABLE', 'The workspace is unavailable after leaving');
select is(public.list_my_workspaces(), '[]'::jsonb, 'The workspace leaves the switcher');
select throws_ok($$select public.leave_workspace('d4000000-0000-4000-8000-0000000000aa')$$, 'P0001', 'UNAVAILABLE', 'Leaving twice is unavailable, not a second removal');
reset role;
select is((select assignee_membership_id from public.tasks where id = 'd4000000-0000-4000-8000-0000000000c1'), 'd4000000-0000-4000-8000-0000000000b3'::uuid, 'The leaver''s assignment stays in history');
select is((select count(*)::int from public.audit_entries where action = 'leave_workspace' and entity_id = 'd4000000-0000-4000-8000-0000000000b3'), 1, 'Leaving is audited once');
set local role authenticated;

-- Declining: the owner invites; a different account cannot decline; the invited one can.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000001', true);
select set_config('test.token', public.create_invitation('d4000000-0000-4000-8000-0000000000aa', 'share-invitee@example.test', 'member')->>'token', true);
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000005', true);
select throws_ok($$select public.decline_invitation(current_setting('test.token'))$$, 'P0001', 'FORBIDDEN', 'A different account cannot decline the invitation');
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000004', true);
select is(public.decline_invitation(current_setting('test.token'))->>'declined', 'true', 'The invited account can decline');
select throws_ok($$select public.accept_invitation(current_setting('test.token'))$$, 'P0001', 'UNAVAILABLE', 'A declined invitation cannot be accepted');
select throws_ok($$select public.peek_invitation(current_setting('test.token'))$$, 'P0001', 'UNAVAILABLE', 'A declined link explains itself instead of offering to join');

-- The owner sees Declined and can send a fresh link that works.
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000001', true);
select is(public.list_team('d4000000-0000-4000-8000-0000000000aa')->'invitations'->0->>'declined', 'true', 'Owner sees the invitation was declined');
select set_config('test.token', public.create_invitation('d4000000-0000-4000-8000-0000000000aa', 'share-invitee@example.test', 'member')->>'token', true);
select is(jsonb_array_length(public.list_team('d4000000-0000-4000-8000-0000000000aa')->'invitations'), 1, 'Resending replaces the declined invitation');
select set_config('request.jwt.claim.sub', 'd4000000-0000-4000-8000-000000000004', true);
select is(public.accept_invitation(current_setting('test.token'))->>'role', 'member', 'The new link can be accepted');

-- Signed-out visitors cannot decline.
set local role anon;
select throws_ok($$select public.decline_invitation('anything')$$, '42501', 'permission denied for function decline_invitation', 'Signed-out visitors cannot decline');

select * from finish();
rollback;
