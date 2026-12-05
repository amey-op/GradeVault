create or replace function public.change_my_username(new_username text)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean text := lower(trim(new_username));
  new_email text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if clean !~ '^[a-z0-9_.]{3,30}$' then
    raise exception 'Username must be 3-30 characters: letters, numbers, _ or .';
  end if;
  new_email := clean || '@gradevault.internal';
  if exists (select 1 from auth.users where lower(email) = new_email and id <> uid)
     or exists (select 1 from public.profiles where lower(username) = clean and id <> uid) then
    raise exception 'Username already taken';
  end if;
  update auth.users set email = new_email, updated_at = now() where id = uid;
  update auth.identities
     set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(new_email)), updated_at = now()
   where user_id = uid and provider = 'email';
  update public.profiles set username = clean where id = uid;
  return clean;
end;
$$;
revoke all on function public.change_my_username(text) from public, anon;
grant execute on function public.change_my_username(text) to authenticated;
