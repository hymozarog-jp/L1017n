begin;

alter table public.store_customer_reviews alter column order_id drop not null;

create or replace function public.has_my_store_review()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.store_customer_reviews where user_id=(select auth.uid())
  );
$$;
revoke all on function public.has_my_store_review() from public,anon;
grant execute on function public.has_my_store_review() to authenticated;

create or replace function public.submit_store_review_with_profile(
  p_order_id uuid, p_rating integer, p_comment text, p_show_avatar boolean
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
  v_review_id uuid;
  v_avatar text;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  if p_order_id is null then
    if p_rating is null or p_rating not between 1 and 5 then
      raise exception 'invalid_review_rating';
    end if;
    if char_length(btrim(coalesce(p_comment,'')))>300 then
      raise exception 'invalid_review_length';
    end if;
    insert into public.store_customer_reviews (user_id,order_id,product_name,rating,comment)
    values (v_uid,null,'تقييم المتجر',p_rating,btrim(coalesce(p_comment,'')))
    returning id into v_review_id;
    v_result := jsonb_build_object('ok',true,'review_id',v_review_id);
  else
    v_result := public.submit_verified_store_review(p_order_id,p_rating,p_comment);
  end if;

  if p_show_avatar is true then
    select coalesce(nullif(raw_user_meta_data->>'avatar_url',''),raw_user_meta_data->>'picture')
    into v_avatar from auth.users where id=v_uid;
    if v_avatar ~ '^https://lh[0-9]+[.]googleusercontent[.]com/[^[:space:]]+$'
      and char_length(v_avatar)<=1024 then
      update public.store_customer_reviews set review_avatar_url=v_avatar
      where id=(v_result->>'review_id')::uuid and user_id=v_uid;
    end if;
  end if;
  return v_result;
end;
$$;
revoke all on function public.submit_store_review_with_profile(uuid,integer,text,boolean) from public,anon;
grant execute on function public.submit_store_review_with_profile(uuid,integer,text,boolean) to authenticated;

-- Keep the existing pagination, ranking-profile privacy and aggregate behavior.
do $$
declare
  v_signature regprocedure;
  v_source text;
begin
  foreach v_signature in array array[
    'public.get_public_verified_store_reviews(integer)'::regprocedure,
    'public.get_public_verified_store_reviews(integer,integer)'::regprocedure
  ] loop
    v_source := pg_get_functiondef(v_signature);
    if position('x.verified_purchase' in v_source)>0 then continue; end if;
    if position('r.review_avatar_url as avatar_url' in v_source)=0
      or position('''avatar_url'',x.avatar_url)' in v_source)=0 then
      raise exception 'Unexpected public review function definition: %',v_signature;
    end if;
    v_source := replace(v_source,'r.review_avatar_url as avatar_url',
      'r.order_id is not null as verified_purchase,r.review_avatar_url as avatar_url');
    v_source := replace(v_source,'''avatar_url'',x.avatar_url)',
      '''avatar_url'',x.avatar_url,''verified_purchase'',x.verified_purchase)');
    execute v_source;
  end loop;
end;
$$;

commit;
