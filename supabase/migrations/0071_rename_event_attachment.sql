-- Renaming a file or link. A pasted screenshot arrives as “image.png”; this is how it gets a real name.
create function public.rename_event_attachment(
  p_workspace_id uuid, p_attachment_id uuid, p_title text, p_expected_version integer
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare saved public.event_attachments;
begin
  select * into saved from public.event_attachments where id = p_attachment_id and workspace_id = p_workspace_id;
  if saved.id is null then
    perform public.require_roles(p_workspace_id, array['owner', 'organizer']::public.member_role[]);
    perform public.raise_app_error('UNAVAILABLE', 'This page isn’t available.');
  end if;
  perform public.require_event_writable(p_workspace_id, saved.event_id);
  if char_length(trim(coalesce(p_title, ''))) not between 1 and 200 then
    perform public.raise_app_error('VALIDATION', 'Enter a name up to 200 characters.');
  end if;
  update public.event_attachments set title = trim(p_title), version = version + 1
  where id = p_attachment_id and workspace_id = p_workspace_id
    and version = p_expected_version and removed_at is null
  returning * into saved;
  if saved.id is null then
    perform public.raise_app_error('CONFLICT', 'This item changed. Reload the latest version.');
  end if;
  perform public.write_audit(p_workspace_id, 'rename_event_attachment', 'event_attachment', saved.id, '{}'::jsonb);
  return public.event_attachment_to_json(saved);
end;
$$;
revoke all on function public.rename_event_attachment(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.rename_event_attachment(uuid, uuid, text, integer) to authenticated;
