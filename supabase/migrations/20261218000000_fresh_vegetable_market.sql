-- Fresh weekly vegetable market plans, selected products, and in-app reminders.
create table if not exists public.fresh_market_catalog (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.fresh_market_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  weekdays smallint[] not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fresh_market_plans_weekdays_valid check (
    cardinality(weekdays) between 1 and 7
    and weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
  )
);

create table if not exists public.fresh_market_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.fresh_market_plans(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric not null check (quantity > 0 and quantity <= 10000),
  created_at timestamptz not null default now(),
  unique(plan_id, product_id)
);

create table if not exists public.fresh_market_reminders (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.fresh_market_plans(id) on delete cascade,
  market_date date not null,
  remind_on date not null,
  status text not null default 'pending'
    check (status in ('pending','confirmed','skipped')),
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(plan_id, market_date)
);

create index if not exists fresh_market_catalog_active_sort_idx
  on public.fresh_market_catalog (sort_order, created_at) where is_active = true;
create index if not exists fresh_market_reminders_plan_date_idx
  on public.fresh_market_reminders (plan_id, market_date, status);

alter table public.fresh_market_catalog enable row level security;
alter table public.fresh_market_plans enable row level security;
alter table public.fresh_market_plan_items enable row level security;
alter table public.fresh_market_reminders enable row level security;

drop policy if exists "Fresh market catalog public read" on public.fresh_market_catalog;
create policy "Fresh market catalog public read"
  on public.fresh_market_catalog for select to anon, authenticated
  using (is_active = true or (select public.is_admin()));

drop policy if exists "Fresh market catalog admin insert" on public.fresh_market_catalog;
create policy "Fresh market catalog admin insert"
  on public.fresh_market_catalog for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Fresh market catalog admin update" on public.fresh_market_catalog;
create policy "Fresh market catalog admin update"
  on public.fresh_market_catalog for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Fresh market catalog admin delete" on public.fresh_market_catalog;
create policy "Fresh market catalog admin delete"
  on public.fresh_market_catalog for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "Fresh market plans owner select" on public.fresh_market_plans;
create policy "Fresh market plans owner select"
  on public.fresh_market_plans for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Fresh market plans owner insert" on public.fresh_market_plans;
create policy "Fresh market plans owner insert"
  on public.fresh_market_plans for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Fresh market plans owner update" on public.fresh_market_plans;
create policy "Fresh market plans owner update"
  on public.fresh_market_plans for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Fresh market plans owner delete" on public.fresh_market_plans;
create policy "Fresh market plans owner delete"
  on public.fresh_market_plans for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Fresh market plan items owner select" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner select"
  on public.fresh_market_plan_items for select to authenticated
  using (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  ));

drop policy if exists "Fresh market plan items owner insert" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner insert"
  on public.fresh_market_plan_items for insert to authenticated
  with check (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ));

drop policy if exists "Fresh market plan items owner update" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner update"
  on public.fresh_market_plan_items for update to authenticated
  using (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ));

drop policy if exists "Fresh market plan items owner delete" on public.fresh_market_plan_items;
create policy "Fresh market plan items owner delete"
  on public.fresh_market_plan_items for delete to authenticated
  using (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ));

drop policy if exists "Fresh market reminders owner select" on public.fresh_market_reminders;
create policy "Fresh market reminders owner select"
  on public.fresh_market_reminders for select to authenticated
  using (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  ));

drop policy if exists "Fresh market reminders owner insert" on public.fresh_market_reminders;
create policy "Fresh market reminders owner insert"
  on public.fresh_market_reminders for insert to authenticated
  with check (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ));

drop policy if exists "Fresh market reminders owner update" on public.fresh_market_reminders;
create policy "Fresh market reminders owner update"
  on public.fresh_market_reminders for update to authenticated
  using (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.fresh_market_plans p
    where p.id = plan_id and p.user_id = (select auth.uid())
  ));
