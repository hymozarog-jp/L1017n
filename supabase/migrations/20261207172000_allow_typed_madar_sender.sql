create or replace function public.submit_madar_topup(p_request_id uuid, p_amount numeric, p_sender_phone text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  customer uuid := auth.uid();
  sender text := public.normalize_store_phone(p_sender_phone);
  saved uuid;
begin
  if customer is null then raise exception 'login_required' using errcode='28000'; end if;
  if p_request_id is null or p_amount is null or p_amount not between 1 and 20 or p_amount <> trunc(p_amount)
     or sender is null or sender !~ '^9[13][0-9]{7}$' or sender = '910005566' then
    raise exception 'invalid_madar_topup' using errcode='22023';
  end if;

  select id into saved from public.topup_requests
   where id=p_request_id and user_id=customer and method='almadar' and amount=p_amount and phone=sender;
  if found then return saved; end if;

  -- Only request a review. A typed sender number is not proof of payment.
  -- Preserve the existing ownership checks for numbers linked to another account.
  if exists (select 1 from public.wallet_accounts where user_id<>customer and libyana_phone=sender)
     or exists (select 1 from public.account_contact_phones where user_id<>customer and phone=sender)
     or exists (select 1 from public.sms_sender_wallet_links where user_id<>customer and provider='almadar' and transfer_phone=sender and verified_at is not null) then
    raise exception 'madar_sender_not_saved' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(1019,hashtext(sender||':'||trim_scale(p_amount)::text));
  if exists (
    select 1 from public.topup_requests
    where user_id<>customer and method='almadar' and status='pending' and amount=p_amount
      and right(public.normalize_store_phone(phone),9)=sender
      and created_at > now() - interval '30 minutes'
  ) then
    raise exception 'madar_sender_not_saved' using errcode='22023';
  end if;

  insert into public.topup_requests(id,user_id,amount,method,phone,transfer_reference)
   values(p_request_id,customer,p_amount,'almadar',sender,'madar-manual:'||p_request_id)
   on conflict (id) do nothing;
  select id into saved from public.topup_requests
   where id=p_request_id and user_id=customer and method='almadar' and amount=p_amount and phone=sender;
  if not found then raise exception 'madar_request_conflict' using errcode='22023'; end if;
  return saved;
end
$$;
