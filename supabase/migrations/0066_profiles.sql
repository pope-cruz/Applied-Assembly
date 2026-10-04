-- A person's name and photo. Both belong to the person, not a workspace, so a change
-- shows in every workspace they belong to. The photo lives in the private `avatars`
-- Storage bucket under `<user id>/<photo id>.jpg`; the browser crops and shrinks it first.
alter table public.profiles add column avatar_path text
  check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$');

create function public.profile_json(p_profile public.profiles)
returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'displayName', p_profile.display_name,
    'avatarPath', p_profile.avatar_path,
    'email', (select u.email from auth.users u where u.id = p_profile.user_id),
    'version', p_profile.version
  );
$$;
revoke all on function public.profile_json(public.profiles) from public, anon, authenticated;

create function public.get_my_profile()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  uid uuid := public.require_user_id();
  rec public.profiles;
begin
  select * into rec from public.profiles where user_id = uid;
  if rec.user_id is null then
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  return public.profile_json(rec);
end;
$$;
revoke all on function public.get_my_profile() from public, anon, authenticated;
grant execute on function public.get_my_profile() to authenticated;

-- Saves the name and photo together. A photo must already be uploaded under the
-- caller's own folder; null removes it.
create function public.update_my_profile(p_display_name text, p_avatar_path text, p_expected_version integer)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := public.require_user_id();
  name text := btrim(coalesce(p_display_name, ''));
  rec public.profiles;
begin
  if char_length(name) not between 1 and 80 then
    perform public.raise_app_error('VALIDATION', 'Check your name and try again.',
      jsonb_build_object('displayName', 'Enter a name of 80 characters or fewer.'));
  end if;
  if p_avatar_path is not null
    and (split_part(p_avatar_path, '/', 1) <> uid::text or p_avatar_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$') then
    perform public.raise_app_error('VALIDATION', 'Upload the photo again.');
  end if;
  select * into rec from public.profiles where user_id = uid for update;
  if rec.user_id is null then
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  if rec.version <> p_expected_version then
    perform public.raise_app_error('CONFLICT', 'Your profile changed somewhere else. Reload it and try again.');
  end if;
  update public.profiles
  set display_name = name, avatar_path = p_avatar_path, version = version + 1
  where user_id = uid
  returning * into rec;
  return public.profile_json(rec);
end;
$$;
revoke all on function public.update_my_profile(text, text, integer) from public, anon, authenticated;
grant execute on function public.update_my_profile(text, text, integer) to authenticated;

-- Storage access check, called by the bucket's policies with the object name.
-- People upload and delete only their own photos. A photo can be read by its owner
-- and by anyone who is an active member of a workspace with them.
create function public.avatar_access(p_object_name text, p_write boolean)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  parts text[] := string_to_array(p_object_name, '/');
  owner_id uuid;
begin
  if uid is null or array_length(parts, 1) <> 2
    or parts[1] !~ '^[0-9a-f-]{36}$' or parts[2] !~ '^[0-9a-f-]{36}\.jpg$' then
    return false;
  end if;
  owner_id := parts[1]::uuid;
  if owner_id = uid then
    return true;
  end if;
  if p_write then
    return false;
  end if;
  return exists (
    select 1
    from public.memberships mine
    join public.memberships theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = uid and mine.removed_at is null
      and theirs.user_id = owner_id and theirs.removed_at is null
  );
end;
$$;
revoke all on function public.avatar_access(text, boolean) from public, anon, authenticated;
grant execute on function public.avatar_access(text, boolean) to authenticated;

-- The bucket and its policies need the Storage service's tables. A database started
-- without Storage (the CI database job) skips this block; every full stack has them.
do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'Storage tables not present; skipping the avatars bucket.';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];
  create policy "avatars are readable by teammates" on storage.objects
    for select to authenticated
    using (bucket_id = 'avatars' and public.avatar_access(name, false));
  create policy "avatars are uploaded by their owner" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'avatars' and public.avatar_access(name, true));
  create policy "avatars are deleted by their owner" on storage.objects
    for delete to authenticated
    using (bucket_id = 'avatars' and public.avatar_access(name, true));
end;
$$;
