-- Landing waitlist: visitors can add an address but never read the list.
begin;
select plan(12);

set local role anon;

select lives_ok($$select public.join_waitlist('  Organizer@Example.TEST ')$$, 'A signed-out visitor can join');
select lives_ok($$select public.join_waitlist('organizer@example.test')$$, 'Joining twice looks the same as joining once');
select throws_ok($$select public.join_waitlist('not an email')$$, 'P0001', 'VALIDATION', 'A malformed address is refused');
select throws_ok($$select public.join_waitlist('')$$, 'P0001', 'VALIDATION', 'An empty address is refused');
select throws_ok($$select public.join_waitlist(repeat('a', 250) || '@example.test')$$, 'P0001', 'VALIDATION', 'An address over 254 characters is refused');
select throws_ok($$select count(*) from public.waitlist_signups$$, '42501', null, 'Visitors cannot read the list');
select throws_ok($$insert into public.waitlist_signups (email) values ('direct@example.test')$$, '42501', null, 'Visitors cannot insert around the function');

set local role authenticated;
select lives_ok($$select public.join_waitlist('member@example.test')$$, 'A signed-in person can join too');
select throws_ok($$select count(*) from public.waitlist_signups$$, '42501', null, 'Signed-in users cannot read the list');

reset role;
select is((select array_agg(email order by email) from public.waitlist_signups where email like '%@example.test'),
  array['member@example.test', 'organizer@example.test'], 'Addresses are stored once, trimmed and lowercased');

-- The flood guard: 30 new addresses in a minute, then a pause.
delete from public.waitlist_signups;
insert into public.waitlist_signups (email) select 'flood' || n || '@example.test' from generate_series(1, 30) n;
set local role anon;
select throws_ok($$select public.join_waitlist('one-more@example.test')$$, 'P0001', 'LIMIT_EXCEEDED', 'A burst of sign-ups is paused');
reset role;
update public.waitlist_signups set created_at = now() - interval '2 minutes';
set local role anon;
select lives_ok($$select public.join_waitlist('one-more@example.test')$$, 'Sign-ups resume after a minute');

select * from finish();
rollback;
