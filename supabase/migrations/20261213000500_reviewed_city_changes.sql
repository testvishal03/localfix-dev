-- Reviewed city corrections for existing approved service areas.
create table public.provider_city_changes (
 id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.provider_profiles(id),
 pincode text not null, locality text not null, old_city text, proposed_city text not null check(length(trim(proposed_city)) between 1 and 100),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 reviewer_id uuid references public.profiles(id), reason text, created_at timestamptz not null default now(), reviewed_at timestamptz,
 foreign key(provider_id,pincode,locality) references public.provider_areas(provider_id,pincode,locality)
);
create unique index city_change_one_pending on public.provider_city_changes(provider_id,pincode,locality) where status='pending';
alter table public.provider_city_changes enable row level security;
revoke all on public.provider_city_changes from public,anon,authenticated;

create function public.submit_city_change(p_pincode text,p_locality text,p_city text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prov public.provider_profiles%rowtype; area public.provider_areas%rowtype; result uuid;
begin
 if p_pincode is null or p_pincode !~ '^[0-9]{6}$' or p_locality is null or length(trim(p_locality)) not between 1 and 100 or p_city is null or length(trim(p_city)) not between 1 and 100 then raise exception 'invalid area' using errcode='22023'; end if;
 select * into prov from public.provider_profiles p where p.user_id=actor and p.verification_status='approved' and p.active for update;
 if not found or not public.is_active_provider() then raise exception 'not authorized' using errcode='42501'; end if;
 select * into area from public.provider_areas a where a.provider_id=prov.id and a.pincode=p_pincode and a.locality=p_locality for update;
 if not found then raise exception 'area unavailable' using errcode='42501'; end if;
 if lower(coalesce(area.city,''))=lower(trim(p_city)) then raise exception 'city unchanged' using errcode='22023'; end if;
 insert into public.provider_city_changes(provider_id,pincode,locality,old_city,proposed_city) values(prov.id,area.pincode,area.locality,area.city,trim(p_city)) returning id into result;
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(actor,'provider.city_change_submitted','provider_profile',prov.id,jsonb_build_object('changeId',result));
 return result;
end $$;
create function public.read_city_changes() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); admin boolean; result jsonb;
begin
 select exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) into admin;
 if not admin and not public.is_active_provider() then raise exception 'not authorized' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'providerId',c.provider_id,'name',pr.display_name,'pincode',c.pincode,'locality',c.locality,'oldCity',c.old_city,'city',c.proposed_city,'status',c.status,'reason',c.reason) order by c.created_at desc,c.id desc),'[]'::jsonb) into result
 from public.provider_city_changes c join public.provider_profiles pp on pp.id=c.provider_id join public.profiles pr on pr.id=pp.user_id where (admin and c.status='pending') or (not admin and pp.user_id=actor);
 return result;
end $$;
create function public.review_city_change(p_id uuid,p_decision text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); change_row public.provider_city_changes%rowtype; prov public.provider_profiles%rowtype; area public.provider_areas%rowtype; provider_id uuid;
begin
 if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_decision not in ('approved','rejected') or p_decision is null or p_reason is null or length(trim(p_reason)) not between 1 and 1000 then raise exception 'invalid decision' using errcode='22023'; end if;
 select c.provider_id into provider_id from public.provider_city_changes c where c.id=p_id;
 select * into prov from public.provider_profiles p where p.id=provider_id for update;
 if not found or prov.verification_status<>'approved' or not prov.active then raise exception 'provider unavailable' using errcode='40001'; end if;
 perform 1 from public.profiles p join auth.users u on u.id=p.id where p.id=prov.user_id and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null for share of p;
 if not found then raise exception 'provider unavailable' using errcode='40001'; end if;
 select * into change_row from public.provider_city_changes c where c.id=p_id and c.provider_id=prov.id for update;
 if not found or change_row.status<>'pending' then raise exception 'state conflict' using errcode='40001'; end if;
 select * into area from public.provider_areas a where a.provider_id=prov.id and a.pincode=change_row.pincode and a.locality=change_row.locality for update;
 if not found or area.city is distinct from change_row.old_city then raise exception 'area changed' using errcode='40001'; end if;
 if p_decision='approved' then update public.provider_areas set city=change_row.proposed_city where provider_id=prov.id and pincode=area.pincode and locality=area.locality; end if;
 update public.provider_city_changes set status=p_decision,reason=trim(p_reason),reviewer_id=actor,reviewed_at=clock_timestamp() where id=p_id;
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(actor,'provider.city_change_'||p_decision,'provider_profile',prov.id,jsonb_build_object('changeId',p_id));
end $$;
revoke all on function public.submit_city_change(text,text,text),public.read_city_changes(),public.review_city_change(uuid,text,text) from public,anon;
grant execute on function public.submit_city_change(text,text,text),public.read_city_changes(),public.review_city_change(uuid,text,text) to authenticated;
