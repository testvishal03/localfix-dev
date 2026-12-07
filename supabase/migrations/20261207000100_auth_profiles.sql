-- A confirmed user may create one non-privileged profile. Conflicts never change roles.
create function public.provision_own_profile(requested_role text, requested_name text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := auth.uid(); existing_role text;
begin
  if actor is null or not exists (select 1 from auth.users where id = actor and email_confirmed_at is not null) then
    raise exception 'verified authentication required' using errcode = '42501';
  end if;
  if requested_role is null or requested_role not in ('customer', 'provider') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if requested_name is null or length(trim(requested_name)) not between 1 and 100 then
    raise exception 'invalid display name' using errcode = '22023';
  end if;
  insert into public.profiles(id, role, display_name) values (actor, requested_role, trim(requested_name))
  on conflict (id) do nothing;
  select role into existing_role from public.profiles where id = actor;
  if existing_role <> requested_role then
    raise exception 'profile already exists' using errcode = '23505';
  end if;
  return existing_role;
end;
$$;
revoke all on function public.provision_own_profile(text,text) from public, anon;
grant execute on function public.provision_own_profile(text,text) to authenticated;

-- Only this allowlisted field may be changed by a user; role and status remain operator-controlled.
create function public.update_own_display_name(requested_name text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare actor uuid := auth.uid(); result text;
begin
  if actor is null or not exists (select 1 from auth.users where id = actor and email_confirmed_at is not null) then
    raise exception 'verified authentication required' using errcode = '42501';
  end if;
  if requested_name is null or length(trim(requested_name)) not between 1 and 100 then
    raise exception 'invalid display name' using errcode = '22023';
  end if;
  update public.profiles set display_name = trim(requested_name), updated_at = now()
    where id = actor and account_status = 'active' returning display_name into result;
  if result is null then raise exception 'profile unavailable' using errcode = '42501'; end if;
  return result;
end;
$$;
revoke all on function public.update_own_display_name(text) from public, anon;
grant execute on function public.update_own_display_name(text) to authenticated;
