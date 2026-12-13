-- Lifecycle operations may update status but must never rewrite agreed terms.
create function public.enforce_immutable_booking_terms() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.id,new.request_id,new.quotation_id,new.customer_id,new.provider_id,new.price_snapshot,new.address_snapshot,new.total_minor,new.currency,new.scheduled_start,new.scheduled_end,new.created_at) is distinct from (old.id,old.request_id,old.quotation_id,old.customer_id,old.provider_id,old.price_snapshot,old.address_snapshot,old.total_minor,old.currency,old.scheduled_start,old.scheduled_end,old.created_at) then
  raise exception 'booking terms are immutable' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function public.enforce_immutable_booking_terms() from public,anon,authenticated;
create trigger bookings_immutable_terms before update on public.bookings for each row execute function public.enforce_immutable_booking_terms();
