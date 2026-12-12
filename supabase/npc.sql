-- WARACIA AI residents: secure insert function for Edge Functions only.
-- Run this file once in Supabase SQL Editor.
create or replace function public.create_npc_reply(
  p_thread_id uuid,
  p_body text,
  p_resident_name text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  next_number integer;
  new_post_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Service role required';
  end if;

  if p_resident_name not in ('ユエン') then
    raise exception 'Unknown resident';
  end if;

  if char_length(trim(p_body)) not between 1 and 1500 then
    raise exception 'NPC reply must be 1-1500 characters';
  end if;

  perform 1
  from public.threads
  where id = p_thread_id
    and is_deleted = false
    and is_locked = false
  for update;

  if not found then
    raise exception 'Thread not found or locked';
  end if;

  select coalesce(max(post_number), 0) + 1
  into next_number
  from public.posts
  where thread_id = p_thread_id;

  insert into public.posts(thread_id, post_number, author_id, author_daily_id, body)
  values (p_thread_id, next_number, null, p_resident_name, trim(p_body))
  returning id into new_post_id;

  return new_post_id;
end;
$$;

revoke all on function public.create_npc_reply(uuid, text, text) from public, anon, authenticated;
grant execute on function public.create_npc_reply(uuid, text, text) to service_role;
