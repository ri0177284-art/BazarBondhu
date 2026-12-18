create or replace function public.enforce_fresh_market_catalog_limit()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_active_count integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('fresh_market_catalog_limit'));
  if new.is_active then
    select count(*) into v_active_count
    from public.fresh_market_catalog c
    where c.is_active = true
      and c.id is distinct from new.id;
    if v_active_count >= 20 then
      raise exception 'টাটকা সবজির বাজারে সর্বোচ্চ ২০টি পণ্য রাখা যাবে।';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists fresh_market_catalog_limit_guard on public.fresh_market_catalog;
create trigger fresh_market_catalog_limit_guard
before insert or update of is_active on public.fresh_market_catalog
for each row execute function public.enforce_fresh_market_catalog_limit();

create or replace function public.validate_fresh_market_plan_item()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if not exists (
    select 1
    from public.fresh_market_catalog c
    join public.products p on p.id = c.product_id
    where c.product_id = new.product_id
      and c.is_active = true
      and p.is_active = true
  ) then
    raise exception 'এই পণ্যটি বর্তমানে টাটকা সবজির বাজারে সক্রিয় নেই।';
  end if;
  return new;
end;
$function$;

drop trigger if exists fresh_market_plan_item_catalog_guard on public.fresh_market_plan_items;
create trigger fresh_market_plan_item_catalog_guard
before insert or update of product_id on public.fresh_market_plan_items
for each row execute function public.validate_fresh_market_plan_item();

drop policy if exists "Fresh market plan items owner insert" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner insert"
  on public.fresh_market_plan_items for insert to authenticated
  with check (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = plan_id and p.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.fresh_market_catalog c
      join public.products pr on pr.id = c.product_id
      where c.product_id = product_id and c.is_active = true and pr.is_active = true
    )
  );

drop policy if exists "Fresh market plan items owner update" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner update"
  on public.fresh_market_plan_items for update to authenticated
  using (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = plan_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = plan_id and p.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.fresh_market_catalog c
      join public.products pr on pr.id = c.product_id
      where c.product_id = product_id and c.is_active = true and pr.is_active = true
    )
  );
