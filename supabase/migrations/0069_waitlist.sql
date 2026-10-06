-- Email addresses left on the landing page by people who want to hear when Brie
-- opens to them. Visitors can only add an address, through join_waitlist; nobody
-- reads the list through the API. Operators read it in the SQL editor
-- (docs/OPERATIONS.md).
create table public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) between 3 and 254 and email = lower(email)),
  created_at timestamptz not null default now()
);
create index waitlist_signups_created_idx on public.waitlist_signups (created_at);
alter table public.waitlist_signups enable row level security;
revoke all on table public.waitlist_signups from public, anon, authenticated;

-- Adds an address, or does nothing if it is already on the list, so the answer
-- never reveals whether someone signed up before.
create function public.join_waitlist(p_email text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  address text := lower(btrim(coalesce(p_email, '')));
begin
  if char_length(address) > 254 or address !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    perform public.raise_app_error('VALIDATION', 'Enter an email address like name@example.com.',
      jsonb_build_object('email', 'Enter an email address like name@example.com.'));
  end if;
  -- Anyone can call this, so cap how fast the list can grow.
  if (select count(*) from public.waitlist_signups where created_at > now() - interval '1 minute') >= 30 then
    perform public.raise_app_error('LIMIT_EXCEEDED', 'A lot of people are signing up right now. Try again in a minute.');
  end if;
  insert into public.waitlist_signups (email) values (address) on conflict (email) do nothing;
end;
$$;
revoke all on function public.join_waitlist(text) from public, anon, authenticated;
grant execute on function public.join_waitlist(text) to anon, authenticated;
