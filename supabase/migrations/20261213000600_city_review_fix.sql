create or replace function public.review_city_change(p_id uuid,p_decision text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); change_row public.provider_city_changes%rowtype; prov public.provider_profiles%rowtype; area public.provider_areas%rowtype; v_provider_id uuid;
begin
 if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_decision not in ('approved','rejected') or p_decision is null or p_reason is null or length(trim(p_reason)) not between 1 and 1000 then raise exception 'invalid decision' using errcode='22023'; end if;
 select c.provider_id into v_provider_id from public.provider_city_changes c where c.id=p_id;
 select * into prov from public.provider_profiles p where p.id=v_provider_id for update;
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
