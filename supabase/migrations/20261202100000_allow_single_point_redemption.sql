do $migration$
declare
  definition text := pg_get_functiondef('public.redeem_store_loyalty(integer,uuid)'::regprocedure);
  previous_rule constant text := 'p_points<100 or p_points>10000 or p_points % 100<>0';
  updated_rule constant text := 'p_points<1 or p_points>10000';
begin
  if strpos(definition, updated_rule) > 0 then
    return;
  end if;
  if strpos(definition, previous_rule) = 0 then
    raise exception 'Unexpected loyalty redemption rule. Inspect the current function before applying this migration.';
  end if;
  execute replace(definition, previous_rule, updated_rule);
end
$migration$;
