begin;
select plan(13);

insert into auth.users (id, email) values
  ('f5300000-0000-4000-8000-000000000001', 'request-owner@example.test');
insert into public.workspaces (id, name, timezone) values
  ('f5300000-0000-4000-8000-0000000000aa', 'Requests', 'America/New_York');
insert into public.memberships (id, workspace_id, user_id, role, email_normalized) values
  ('f5300000-0000-4000-8000-0000000000a1', 'f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-000000000001', 'owner', 'request-owner@example.test');
-- Hack Night is Thursday 2026-12-10 at 6 PM in New York (23:00 UTC).
insert into public.events (id, workspace_id, title, starts_at, ends_at, timezone, lead_membership_id, created_by) values
  ('f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000aa', 'Hack Night', '2026-12-10 23:00+00', '2026-12-11 02:00+00', 'America/New_York', 'f5300000-0000-4000-8000-0000000000a1', 'f5300000-0000-4000-8000-000000000001'),
  ('f5300000-0000-4000-8000-0000000000e2', 'f5300000-0000-4000-8000-0000000000aa', 'Spring Demo Day', now() - interval '30 days', now() - interval '30 days' + interval '3 hours', 'America/New_York', null, 'f5300000-0000-4000-8000-000000000001');
insert into public.venues (id, workspace_id, name, venue_type, lead_time_days, booking_contact, created_by) values
  ('f5300000-0000-4000-8000-0000000000d1', 'f5300000-0000-4000-8000-0000000000aa', 'Kimmel 905', 'nyu_room', 14, 'rooms@nyu.test', 'f5300000-0000-4000-8000-000000000001'),
  ('f5300000-0000-4000-8000-0000000000d2', 'f5300000-0000-4000-8000-0000000000aa', 'Loft', 'outside', 7, '', 'f5300000-0000-4000-8000-000000000001'),
  ('f5300000-0000-4000-8000-0000000000d0', 'f5300000-0000-4000-8000-0000000000aa', 'Lounge', 'nyu_room', 0, '', 'f5300000-0000-4000-8000-000000000001');

create function pg_temp.requests(p_event uuid) returns text[] language sql as $$
  select coalesce(array_agg(t.title || ':' || coalesce(t.due_date::text, '-') || ':' || t.status
    || case when t.removed_at is null then '' else ':removed' end order by t.title), '{}')
  from public.tasks t where t.event_id = p_event and t.request_venue_id is not null;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f5300000-0000-4000-8000-000000000001', true);
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000d1', 1);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Kimmel 905:2026-11-26:todo'], 'Linking a venue adds a request due lead time before the event day');
select is((select array[assignee_membership_id::text, notes] from public.tasks where request_venue_id is not null),
  array['f5300000-0000-4000-8000-0000000000a1', E'Kimmel 905 needs 14 days’ notice.\nrooms@nyu.test'], 'The request goes to the event lead with how to book');

set local role authenticated;
select public.update_event('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'Hack Night', '', '', '2026-12-17 23:00+00', '2026-12-18 02:00+00', 'America/New_York', 'f5300000-0000-4000-8000-0000000000a1', 'draft', 2);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Kimmel 905:2026-12-03:todo'], 'Moving the event moves the open request');

set local role authenticated;
select public.save_venue(p_workspace_id => 'f5300000-0000-4000-8000-0000000000aa', p_venue_id => 'f5300000-0000-4000-8000-0000000000d1', p_name => 'Kimmel 905', p_venue_type => 'nyu_room', p_capacity => null, p_address => '', p_cost_notes => '', p_accessibility => '', p_equipment => '', p_booking_contact => 'rooms@nyu.test', p_booking_link => '', p_lead_time_days => 10, p_restrictions => '', p_notes => '', p_expected_version => 1);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Kimmel 905:2026-12-07:todo'], 'Changing the lead time moves the open request');

set local role authenticated;
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000d2', 3);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Loft:2026-12-10:todo'], 'Switching venues replaces an open request');

set local role authenticated;
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000d0', 4);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), '{}'::text[], 'A venue without lead time needs no request');

set local role authenticated;
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000d2', 5);
reset role;
select set_config('test.loft', (select id::text from public.tasks where request_venue_id = 'f5300000-0000-4000-8000-0000000000d2'), true);
set local role authenticated;
select public.set_task_status('f5300000-0000-4000-8000-0000000000aa', current_setting('test.loft')::uuid, 'done', 1);
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'f5300000-0000-4000-8000-0000000000d1', 6);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Kimmel 905:2026-12-07:todo', 'Request Loft:2026-12-10:done'], 'A done request stays when the venue changes');

select set_config('test.kimmel', (select id::text from public.tasks where request_venue_id = 'f5300000-0000-4000-8000-0000000000d1'), true);
set local role authenticated;
select public.remove_task('f5300000-0000-4000-8000-0000000000aa', current_setting('test.kimmel')::uuid, 1);
select public.update_event('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'Hack Night', '', '', '2026-12-18 23:00+00', '2026-12-19 02:00+00', 'America/New_York', 'f5300000-0000-4000-8000-0000000000a1', 'draft', 7);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e1'), array['Request Kimmel 905:2026-12-07:todo:removed', 'Request Loft:2026-12-10:done'], 'A removed request is not added back');

set local role authenticated;
select public.set_event_venue('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e2', 'f5300000-0000-4000-8000-0000000000d1', 1);
reset role;
select is(pg_temp.requests('f5300000-0000-4000-8000-0000000000e2'), '{}'::text[], 'Linking a venue to a past event adds no request');

set local role authenticated;
select set_config('test.copy', public.duplicate_event('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'Hack Night II', '2027-02-04 23:00+00', '2027-02-05 02:00+00', 'America/New_York', 'request-dup-0001')->>'id', true);
reset role;
select is((select venue_id from public.events where id = current_setting('test.copy')::uuid), 'f5300000-0000-4000-8000-0000000000d1'::uuid, 'Duplicating keeps the venue');
select is(pg_temp.requests(current_setting('test.copy')::uuid), array['Request Kimmel 905:2027-01-25:todo'], 'The copy gets its own request from its new date, not the source’s');
select is((select count(*)::int from public.tasks where event_id = current_setting('test.copy')::uuid and title like 'Request %'), 1, 'Source requests are not copied as plain to-dos');

update public.venues set removed_at = now() where id = 'f5300000-0000-4000-8000-0000000000d1';
set local role authenticated;
select set_config('test.copy2', public.duplicate_event('f5300000-0000-4000-8000-0000000000aa', 'f5300000-0000-4000-8000-0000000000e1', 'Hack Night III', '2027-03-04 23:00+00', '2027-03-05 02:00+00', 'America/New_York', 'request-dup-0002')->>'id', true);
reset role;
select is((select venue_id from public.events where id = current_setting('test.copy2')::uuid), null, 'An archived venue is not carried to a copy');

select * from finish();
rollback;
