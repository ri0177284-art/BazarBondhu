create table if not exists public.family_vegetable_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  member_id uuid not null references public.family_nutrition_members(id) on delete cascade,
  vegetable_name text not null check (char_length(btrim(vegetable_name)) between 1 and 60),
  grams numeric(8,2) not null check (grams > 0 and grams <= 3000),
  kcal_per_100g numeric(7,2) not null check (kcal_per_100g >= 0 and kcal_per_100g <= 200),
  consumed_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists family_vegetable_logs_user_member_date_idx
  on public.family_vegetable_logs (user_id, member_id, consumed_on);

alter table public.family_vegetable_logs enable row level security;
grant select, insert, delete on public.family_vegetable_logs to authenticated;

drop policy if exists "Users can view own family vegetable logs" on public.family_vegetable_logs;
create policy "Users can view own family vegetable logs"
  on public.family_vegetable_logs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add own family vegetable logs" on public.family_vegetable_logs;
create policy "Users can add own family vegetable logs"
  on public.family_vegetable_logs for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.family_nutrition_members member
      where member.id = member_id and member.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete own family vegetable logs" on public.family_vegetable_logs;
create policy "Users can delete own family vegetable logs"
  on public.family_vegetable_logs for delete to authenticated
  using ((select auth.uid()) = user_id);
