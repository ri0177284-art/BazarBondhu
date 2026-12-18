create table if not exists public.family_nutrition_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  age numeric(5,2) not null check (age >= 0 and age <= 100),
  sex text not null check (sex in ('male', 'female')),
  weight_kg numeric(6,2) not null check (weight_kg > 0 and weight_kg <= 300),
  height_cm numeric(6,2) not null check (height_cm > 0 and height_cm <= 250),
  activity_level text not null default 'sedentary'
    check (activity_level in ('sedentary', 'low', 'active')),
  created_at timestamptz not null default now()
);

create index if not exists family_nutrition_members_user_id_idx
  on public.family_nutrition_members (user_id);

alter table public.family_nutrition_members enable row level security;

grant select, insert, delete on public.family_nutrition_members to authenticated;

drop policy if exists "Users can view own family nutrition members" on public.family_nutrition_members;
create policy "Users can view own family nutrition members"
  on public.family_nutrition_members for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add own family nutrition members" on public.family_nutrition_members;
create policy "Users can add own family nutrition members"
  on public.family_nutrition_members for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own family nutrition members" on public.family_nutrition_members;
create policy "Users can delete own family nutrition members"
  on public.family_nutrition_members for delete to authenticated
  using ((select auth.uid()) = user_id);