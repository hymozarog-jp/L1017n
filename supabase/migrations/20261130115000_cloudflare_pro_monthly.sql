begin;

insert into public.products (product_key,name,description,game,amount,price,active,stock_quantity,sort_order)
values ('cloudflare-pro-monthly','اشتراك Cloudflare Pro لمدة شهر','تسليم يدوي عبر واتساب بعد الدفع','subscriptions',1,245,true,1,1301)
on conflict (product_key) do nothing;

create table if not exists private.cloudflare_checkout_requests (
  user_id uuid not null,
  request_id uuid not null,
  order_id uuid not null references public.purchase_orders(id) on delete cascade,
  primary key (user_id,request_id)
);
alter table private.cloudflare_checkout_requests enable row level security;
revoke all on private.cloudflare_checkout_requests from public,anon,authenticated;

create or replace function private.adjust_cloudflare_stock()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.products where id=new.product_id and product_key='cloudflare-pro-monthly') then
      return new;
    end if;
    if new.amount is distinct from 1 or new.roblox_username is distinct from 'CLOUDFLARE_MANUAL' then
      raise exception 'invalid_cloudflare_order';
    end if;
    update public.products set stock_quantity=stock_quantity-1, updated_at=now()
      where id=new.product_id and active and stock_quantity>0
        and price=new.unit_price and price=new.total_amount;
    if not found then raise exception 'cloudflare_out_of_stock_or_price_changed'; end if;
  else
    if new.status in ('rejected','refunded') and old.status not in ('rejected','refunded') then
      update public.products set stock_quantity=stock_quantity+1, updated_at=now()
        where id=old.product_id and product_key='cloudflare-pro-monthly' and stock_quantity is not null;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.adjust_cloudflare_stock() from public,anon,authenticated;
drop trigger if exists reserve_cloudflare_stock on public.purchase_orders;
create trigger reserve_cloudflare_stock before insert on public.purchase_orders
for each row execute function private.adjust_cloudflare_stock();
drop trigger if exists restore_cloudflare_stock on public.purchase_orders;
create trigger restore_cloudflare_stock after update of status on public.purchase_orders
for each row execute function private.adjust_cloudflare_stock();

create or replace function public.purchase_cloudflare_subscription(p_request_id uuid,p_expected_price numeric)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  customer uuid := auth.uid();
  offer public.products%rowtype;
  purchase public.purchase_orders%rowtype;
begin
  if customer is null then raise exception 'not_authenticated'; end if;
  if p_request_id is null then raise exception 'invalid_request_id'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(customer::text||':'||p_request_id::text,0));
  select o.* into purchase
  from private.cloudflare_checkout_requests r
  join public.purchase_orders o on o.id=r.order_id
  where r.user_id=customer and r.request_id=p_request_id;

  if not found then
    select * into offer from public.products
    where product_key='cloudflare-pro-monthly' and active for update;
    if not found or coalesce(offer.stock_quantity,0)<1 then raise exception 'cloudflare_out_of_stock'; end if;
    if p_expected_price is distinct from offer.price then raise exception 'cloudflare_price_changed'; end if;

    select * into purchase from public.create_purchase_order(offer.id,'CLOUDFLARE_MANUAL');
    insert into private.cloudflare_checkout_requests (user_id,request_id,order_id)
      values (customer,p_request_id,purchase.id);
  end if;

  return jsonb_build_object('id',purchase.id,'total_amount',purchase.total_amount,'status',purchase.status);
end;
$$;

revoke all on function public.purchase_cloudflare_subscription(uuid,numeric) from public,anon;
grant execute on function public.purchase_cloudflare_subscription(uuid,numeric) to authenticated;

commit;
