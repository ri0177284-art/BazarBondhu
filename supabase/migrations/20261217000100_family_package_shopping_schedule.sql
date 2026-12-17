alter table public.orders
  add column if not exists shopping_schedule jsonb;

create or replace function public.save_order_shopping_schedule(
  p_order_id uuid,
  p_schedule jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_package_id text;
  v_period text;
  v_frequency integer;
  v_selection_count integer;
  v_distinct_count integer;
begin
  if auth.uid() is null then
    raise exception 'Please login first';
  end if;

  if p_schedule is null or pg_catalog.jsonb_typeof(p_schedule) <> 'object' then
    raise exception 'Invalid shopping schedule';
  end if;

  v_period := p_schedule ->> 'period';
  begin
    v_frequency := (p_schedule ->> 'frequency')::integer;
  exception when others then
    raise exception 'Invalid shopping frequency';
  end;

  if v_frequency is null then
    raise exception 'Invalid shopping frequency';
  end if;

  select o.package_id into v_package_id
  from public.orders o
  where o.id = p_order_id and o.user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_package_id = 'weekly-family' and v_period = 'weekly' then
    if v_frequency < 1 or v_frequency > 7
       or pg_catalog.jsonb_typeof(p_schedule -> 'days') <> 'array' then
      raise exception 'Invalid weekly shopping schedule';
    end if;
    v_selection_count := pg_catalog.jsonb_array_length(p_schedule -> 'days');
    select count(distinct x.value) into v_distinct_count
    from pg_catalog.jsonb_array_elements_text(p_schedule -> 'days') as x(value);
    if v_selection_count <> v_frequency or v_distinct_count <> v_frequency
       or exists (
         select 1 from pg_catalog.jsonb_array_elements_text(p_schedule -> 'days') as x(value)
         where x.value not in ('saturday','sunday','monday','tuesday','wednesday','thursday','friday')
       ) then
      raise exception 'নির্বাচিত সপ্তাহের দিনগুলো যাচাই করুন।';
    end if;
  elsif v_package_id = 'family-monthly' and v_period = 'monthly' then
    if v_frequency < 1 or v_frequency > 12
       or pg_catalog.jsonb_typeof(p_schedule -> 'dates') <> 'array' then
      raise exception 'Invalid monthly shopping schedule';
    end if;
    v_selection_count := pg_catalog.jsonb_array_length(p_schedule -> 'dates');
    select count(distinct x.value) into v_distinct_count
    from pg_catalog.jsonb_array_elements_text(p_schedule -> 'dates') as x(value);
    if v_selection_count <> v_frequency or v_distinct_count <> v_frequency
       or exists (
         select 1 from pg_catalog.jsonb_array_elements_text(p_schedule -> 'dates') as x(value)
         where x.value !~ '^(?:[1-9]|[12][0-9]|3[01])$'
       ) then
      raise exception 'নির্বাচিত মাসের তারিখগুলো যাচাই করুন।';
    end if;
  else
    raise exception 'Schedule does not match the selected family package';
  end if;

  update public.orders
  set shopping_schedule = p_schedule
  where id = p_order_id and user_id = auth.uid();
end;
$function$;

revoke all on function public.save_order_shopping_schedule(uuid, jsonb) from public;
grant execute on function public.save_order_shopping_schedule(uuid, jsonb) to authenticated;
