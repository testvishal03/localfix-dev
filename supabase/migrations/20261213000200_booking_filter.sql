create function public.read_filtered_bookings(p_status text default null,p_before timestamptz default null,p_before_id uuid default null,p_limit integer default 10) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); customer boolean:=public.is_active_customer(); provider boolean:=public.is_active_provider(); result jsonb;
begin
 if not customer and not provider then raise exception 'not authorized' using errcode='42501'; end if;
 if p_limit is null or p_limit not between 1 and 20 or (p_before is null)<>(p_before_id is null) or (p_status is not null and p_status not in ('pending_confirmation','confirmed','declined','cancelled','in_progress','work_done','completed','disputed')) then raise exception 'invalid filters' using errcode='22023'; end if;
 with page as (select b.* from public.bookings b where ((customer and b.customer_id=actor) or (provider and exists(select 1 from public.provider_profiles p where p.id=b.provider_id and p.user_id=actor))) and (p_status is null or b.status=p_status) and (p_before is null or (b.created_at,b.id)<(p_before,p_before_id)) order by b.created_at desc,b.id desc limit p_limit+1)
 select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'requestId',b.request_id,'quotationId',b.quotation_id,'status',b.status,'terms',b.price_snapshot,'totalMinor',b.total_minor,'currency',b.currency,'start',b.scheduled_start,'end',b.scheduled_end,'createdAt',b.created_at,'address',case when customer or (provider and b.status in ('confirmed','in_progress','work_done','completed','disputed')) then b.address_snapshot else null end) order by b.created_at desc,b.id desc),'[]'::jsonb) into result from page b;
 return result;
end $$;
revoke all on function public.read_filtered_bookings(text,timestamptz,uuid,integer) from public,anon;
grant execute on function public.read_filtered_bookings(text,timestamptz,uuid,integer) to authenticated;
