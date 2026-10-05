-- Team visibility and self-service membership: anyone can leave a workspace they
-- don't own, change their own display name, and decline an invitation. A declined
-- invitation stays on the owner's list, marked Declined, until they resend or revoke it.

alter table public.invitations add column declined_at timestamptz;

create or replace function public.peek_invitation(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  invite public.invitations;
  member public.memberships;
  workspace_name text;
begin
  if p_token is null or p_token = '' then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;

  select * into invite
  from public.invitations
  where token_hash = extensions.digest(p_token, 'sha256');

  if invite.id is null or invite.revoked_at is not null then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;

  if invite.accepted_at is not null then
    select * into member
    from public.memberships
    where workspace_id = invite.workspace_id
      and user_id = auth.uid()
      and email_normalized = invite.email_normalized
      and removed_at is null;
    if member.id is null then
      perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
    end if;
  elsif invite.declined_at is not null then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation was declined. Ask the workspace owner for a new link if you change your mind.');
  elsif invite.expires_at < now() then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;

  select name into workspace_name from public.workspaces where id = invite.workspace_id;
  return jsonb_build_object(
    'workspaceName', workspace_name,
    'role', case when member.id is not null then member.role else invite.role end,
    'emailMasked', concat(left(invite.email_normalized, 2), '***@', split_part(invite.email_normalized, '@', 2)),
    'expiresAt', invite.expires_at,
    'alreadyMember', member.id is not null,
    'workspaceId', case when member.id is not null then invite.workspace_id else null end
  );
end;
$$;

create or replace function public.accept_invitation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
  user_email text;
  invite public.invitations;
  existing public.memberships;
  new_membership public.memberships;
  profile_name text;
begin
  uid := public.require_user_id();
  select email into user_email from auth.users where id = uid;
  select * into invite
  from public.invitations
  where token_hash = extensions.digest(p_token, 'sha256')
  for update;
  if invite.id is null or invite.revoked_at is not null or invite.declined_at is not null or invite.expires_at < now() then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;
  if public.normalize_email(user_email) <> invite.email_normalized then
    perform public.raise_app_error(
      'FORBIDDEN',
      'Sign in with the invited email to accept this invitation.'
    );
  end if;

  select * into existing
  from public.memberships
  where workspace_id = invite.workspace_id
    and user_id = uid
    and removed_at is null;

  if existing.id is not null then
    update public.invitations
    set accepted_at = coalesce(accepted_at, now()), version = version + 1
    where id = invite.id and accepted_at is null;
    return jsonb_build_object(
      'workspaceId', invite.workspace_id,
      'alreadyMember', true,
      'role', existing.role
    );
  end if;

  if invite.accepted_at is not null then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;

  select p.display_name into profile_name from public.profiles p where p.user_id = uid;

  insert into public.memberships (workspace_id, user_id, role, email_normalized)
  values (invite.workspace_id, uid, invite.role, invite.email_normalized)
  returning * into new_membership;

  update public.invitations
  set accepted_at = now(), version = version + 1
  where id = invite.id;

  return jsonb_build_object(
    'workspaceId', invite.workspace_id,
    'alreadyMember', false,
    'role', new_membership.role,
    'displayName', profile_name
  );
end;
$$;

-- Only the invited person can decline, so a forwarded link can't be used to turn someone else's invitation down.
create or replace function public.decline_invitation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
  user_email text;
  invite public.invitations;
begin
  uid := public.require_user_id();
  select email into user_email from auth.users where id = uid;
  select * into invite
  from public.invitations
  where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256')
  for update;
  if invite.id is null or invite.revoked_at is not null or invite.accepted_at is not null or invite.expires_at < now() then
    perform public.raise_app_error('UNAVAILABLE', 'This invitation isn’t available.');
  end if;
  if public.normalize_email(user_email) <> invite.email_normalized then
    perform public.raise_app_error('FORBIDDEN', 'Sign in with the invited email to decline this invitation.');
  end if;
  if invite.declined_at is null then
    update public.invitations
    set declined_at = now(), version = version + 1
    where id = invite.id;
    perform public.write_audit(invite.workspace_id, 'decline_invitation', 'invitation', invite.id, '{}'::jsonb);
  end if;
  return jsonb_build_object('declined', true);
end;
$$;

-- The owner can't leave; they transfer ownership first. Assignments stay in the workspace's history, as with removal.
create or replace function public.leave_workspace(p_workspace_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
begin
  perform 1 from public.workspaces where id = p_workspace_id for update;
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer', 'member']::public.member_role[]);
  if actor.role = 'owner' then
    perform public.raise_app_error('FORBIDDEN', 'Transfer ownership before leaving this workspace.');
  end if;
  perform public.write_audit(p_workspace_id, 'leave_workspace', 'membership', actor.id, '{}'::jsonb);
  update public.memberships
  set removed_at = now(), version = version + 1
  where id = actor.id and removed_at is null;
  return jsonb_build_object('left', true);
end;
$$;

create or replace function public.update_display_name(p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
  new_name text;
begin
  uid := public.require_user_id();
  new_name := trim(coalesce(p_display_name, ''));
  if char_length(new_name) < 1 or char_length(new_name) > 80 then
    perform public.raise_app_error(
      'VALIDATION',
      'Enter a name up to 80 characters.',
      jsonb_build_object('displayName', 'Enter a name up to 80 characters.')
    );
  end if;
  insert into public.profiles (user_id, display_name)
  values (uid, new_name)
  on conflict (user_id) do update
    set display_name = excluded.display_name,
        version = public.profiles.version + 1;
  return jsonb_build_object('displayName', new_name);
end;
$$;

-- Everyone can read the team's names and roles; emails, former members, and invitations stay owner-only.
create or replace function public.list_team(p_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor public.memberships;
begin
  actor := public.require_roles(p_workspace_id, array['owner', 'organizer', 'member']::public.member_role[]);
  return jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'userId', m.user_id,
        'role', m.role,
        'email', case when actor.role = 'owner' then m.email_normalized else null end,
        'displayName', p.display_name,
        'joinedAt', m.joined_at,
        'removedAt', m.removed_at,
        'former', m.removed_at is not null,
        'version', m.version
      ) order by m.removed_at nulls first, p.display_name)
      from public.memberships m
      join public.profiles p on p.user_id = m.user_id
      where m.workspace_id = p_workspace_id
        and (m.removed_at is null or actor.role = 'owner')
    ), '[]'::jsonb),
    'invitations', case when actor.role = 'owner' then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'email', i.email_normalized,
        'role', i.role,
        'expiresAt', i.expires_at,
        'expired', i.expires_at < now(),
        'declined', i.declined_at is not null
      ) order by i.created_at desc)
      from public.invitations i
      where i.workspace_id = p_workspace_id
        and i.accepted_at is null
        and i.revoked_at is null
    ), '[]'::jsonb) else '[]'::jsonb end
  );
end;
$$;

revoke all on function public.decline_invitation(text) from public, anon;
revoke all on function public.leave_workspace(uuid) from public, anon;
revoke all on function public.update_display_name(text) from public, anon;
grant execute on function public.decline_invitation(text) to authenticated;
grant execute on function public.leave_workspace(uuid) to authenticated;
grant execute on function public.update_display_name(text) to authenticated;
