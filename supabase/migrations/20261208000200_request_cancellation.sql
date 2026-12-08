-- Preserve cancellation of an open request even when quotes exist.
create or replace function public.update_customer_request(p_id uuid,p_revision integer,p_action text,p_description text,p_start timestamptz,p_end timestamptz,p_budget integer) returns integer language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); req public.service_requests%rowtype;
begin
 if not public.is_active_customer() then raise exception 'not authorized' using errcode='42501'; end if;
 select * into req from public.service_requests where id=p_id and customer_id=actor for update;
 if not found then raise exception 'request unavailable' using errcode='42501'; end if;
 if req.status<>'open' or req.revision is distinct from p_revision or (p_action='edit' and exists(select 1 from public.quotations where request_id=req.id)) then raise exception 'request state conflict' using errcode='40001'; end if;
 if p_action='cancel' then update public.service_requests set status='cancelled',revision=revision+1,updated_at=now() where id=req.id returning revision into p_revision; return p_revision; end if;
 if p_action is distinct from 'edit' or p_description is null or length(trim(p_description)) not between 10 and 2000 or p_start is null or p_end is null or p_start<=now() or p_end<=p_start or p_end>p_start+interval '30 days' or p_start>now()+interval '1 year' or (p_budget is not null and p_budget not between 0 and 100000000) then raise exception 'invalid request' using errcode='22023'; end if;
 update public.service_requests set description=trim(p_description),preferred_start=p_start,preferred_end=p_end,budget_minor=p_budget,revision=revision+1,updated_at=now() where id=req.id returning revision into p_revision;
 return p_revision;
end $$;

