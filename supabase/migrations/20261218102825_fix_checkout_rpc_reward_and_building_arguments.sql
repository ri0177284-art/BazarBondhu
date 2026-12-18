-- Keep checkout RPC arguments aligned with Customer.jsx.
-- This wrapper preserves reward redemption and stores building/flat/road details.
CREATE OR REPLACE FUNCTION public.create_order_with_payment_atomic(
  p_customer_name text,
  p_phone text,
  p_delivery_address text,
  p_payment_method text,
  p_service_charge numeric,
  p_delivery_fee numeric,
  p_items jsonb,
  p_transaction_id text,
  p_package_id text,
  p_reward_points integer,
  p_building_name text,
  p_flat_number text,
  p_road_block text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_order_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please login first';
  END IF;

  IF p_building_name IS NULL OR pg_catalog.btrim(p_building_name) = ''
     OR p_flat_number IS NULL OR pg_catalog.btrim(p_flat_number) = '' THEN
    RAISE EXCEPTION 'ভবনের নাম ও ফ্ল্যাট নম্বর দিতে হবে।';
  END IF;

  v_order_id := public.create_order_with_payment_atomic(
    p_customer_name,
    p_phone,
    p_delivery_address,
    p_payment_method,
    p_service_charge,
    p_delivery_fee,
    p_items,
    p_transaction_id,
    p_package_id,
    COALESCE(p_reward_points, 0)
  );

  UPDATE public.orders
  SET building_name = pg_catalog.btrim(p_building_name),
      flat_number = pg_catalog.btrim(p_flat_number),
      road_block = NULLIF(pg_catalog.btrim(COALESCE(p_road_block, '')), '')
  WHERE id = v_order_id
    AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ডেলিভারি তথ্য সংরক্ষণ করা যায়নি।';
  END IF;

  RETURN v_order_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_order_with_payment_atomic(
  text, text, text, text, numeric, numeric, jsonb, text, text, integer, text, text, text
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.create_order_with_payment_atomic(
  text, text, text, text, numeric, numeric, jsonb, text, text, integer, text, text, text
) TO authenticated;

NOTIFY pgrst, 'reload schema';
