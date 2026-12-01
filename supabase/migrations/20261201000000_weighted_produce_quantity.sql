-- Support fractional kilogram quantities for ginger, potato and green chilli.
-- Product stock is stored in kilograms, so it must retain fractional deductions.
ALTER TABLE public.products
  ALTER COLUMN stock TYPE numeric(12,3)
  USING stock::numeric;

DO $migration$
DECLARE
  r record;
  v_definition text;
  v_original text;
  v_validation text := $validation$
    IF v_product_name = 'আদা'
       AND (v_item.quantity < 0.1 OR mod(v_item.quantity * 10, 1) <> 0) THEN
      RAISE EXCEPTION 'আদার সর্বনিম্ন পরিমাণ ১০০ গ্রাম এবং ১০০ গ্রাম করে নিতে হবে।';
    ELSIF v_product_name IN ('আলু', 'কাঁচামরিচ')
       AND (v_item.quantity < 0.5 OR mod(v_item.quantity * 2, 1) <> 0) THEN
      RAISE EXCEPTION 'আলু ও কাঁচা মরিচের সর্বনিম্ন পরিমাণ ৫০০ গ্রাম এবং ৫০০ গ্রাম করে নিতে হবে।';
    END IF;
$validation$;
  v_anchor text := E'    IF NOT FOUND THEN\n      RAISE EXCEPTION ''Product is unavailable'';\n    END IF;\n\n    IF v_unit_price IS NULL';
  v_replacement text;
BEGIN
  v_replacement := E'    IF NOT FOUND THEN\n      RAISE EXCEPTION ''Product is unavailable'';\n    END IF;\n\n' || v_validation || E'\n    IF v_unit_price IS NULL';
  FOR r IN
    SELECT p.oid
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'create_order_with_payment_atomic'
      AND p.pronargs IN (8, 9)
  LOOP
    v_definition := pg_get_functiondef(r.oid);
    v_original := v_definition;
    IF position('quantity numeric' in v_definition) = 0 THEN
      v_definition := replace(v_definition, 'quantity integer', 'quantity numeric');
    END IF;
    IF position('আদার সর্বনিম্ন পরিমাণ' in v_definition) = 0 THEN
      v_definition := replace(v_definition, v_anchor, v_replacement);
    END IF;
    IF position('quantity numeric' in v_definition) = 0
       OR position('আদার সর্বনিম্ন পরিমাণ' in v_definition) = 0
       OR position('আলু ও কাঁচা মরিচের সর্বনিম্ন' in v_definition) = 0 THEN
      RAISE EXCEPTION 'Could not safely update create_order_with_payment_atomic overload %', r.oid;
    END IF;
    EXECUTE v_definition;
  END LOOP;
END
$migration$;
