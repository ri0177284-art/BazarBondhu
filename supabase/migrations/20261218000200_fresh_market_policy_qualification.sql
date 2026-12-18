drop policy if exists "Fresh market plan items owner insert" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner insert"
  on public.fresh_market_plan_items for insert to authenticated
  with check (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = fresh_market_plan_items.plan_id and p.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.fresh_market_catalog c
      join public.products pr on pr.id = c.product_id
      where c.product_id = fresh_market_plan_items.product_id
        and c.is_active = true and pr.is_active = true
    )
  );

drop policy if exists "Fresh market plan items owner update" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner update"
  on public.fresh_market_plan_items for update to authenticated
  using (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = fresh_market_plan_items.plan_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.fresh_market_plans p
      where p.id = fresh_market_plan_items.plan_id and p.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.fresh_market_catalog c
      join public.products pr on pr.id = c.product_id
      where c.product_id = fresh_market_plan_items.product_id
        and c.is_active = true and pr.is_active = true
    )
  );
