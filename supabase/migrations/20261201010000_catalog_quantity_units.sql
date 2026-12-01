-- Generalize customer quantity steps for every kilogram-based catalog item.
-- Correct branded atta variants that are sold as sealed packets.
UPDATE public.products
SET unit = 'প্যাকেট'
WHERE name = 'আটা'
  AND brand IS NOT NULL
  AND variant IN ('1kg', '2kg')
  AND unit = 'কেজি';

DO $$
DECLARE
  v_signature text;
  v_definition text;
  v_old_rules text := $old$
    IF v_product_name = 'আদা'
       AND (v_item.quantity < 0.1 OR mod(v_item.quantity * 10, 1) <> 0) THEN
      RAISE EXCEPTION 'আদার সর্বনিম্ন পরিমাণ ১০০ গ্রাম এবং ১০০ গ্রাম করে নিতে হবে।';
    ELSIF v_product_name IN ('আলু', 'কাঁচামরিচ')
       AND (v_item.quantity < 0.5 OR mod(v_item.quantity * 2, 1) <> 0) THEN
      RAISE EXCEPTION 'আলু ও কাঁচা মরিচের সর্বনিম্ন পরিমাণ ৫০০ গ্রাম এবং ৫০০ গ্রাম করে নিতে হবে।';
    END IF;
  $old$;
  v_new_rules text := $new$
    IF v_product_unit IN ('kg', 'কেজি') THEN
      IF v_product_name = 'আদা'
         AND (v_item.quantity < 0.1 OR mod(v_item.quantity * 10, 1) <> 0) THEN
        RAISE EXCEPTION 'আদার সর্বনিম্ন পরিমাণ ১০০ গ্রাম এবং ১০০ গ্রাম করে নিতে হবে।';
      ELSIF v_product_name IN ('আলু', 'কাঁচামরিচ')
         AND (v_item.quantity < 0.5 OR mod(v_item.quantity * 2, 1) <> 0) THEN
        RAISE EXCEPTION 'আলু ও কাঁচা মরিচের সর্বনিম্ন পরিমাণ ৫০০ গ্রাম এবং ৫০০ গ্রাম করে নিতে হবে।';
      ELSIF v_product_name = 'চাল'
         AND (v_item.quantity < 1 OR mod(v_item.quantity, 1) <> 0) THEN
        RAISE EXCEPTION 'চাল সর্বনিম্ন ১ কেজি এবং ১ কেজি করে নিতে হবে।';
      ELSIF v_product_name NOT IN ('আদা', 'আলু', 'কাঁচামরিচ', 'চাল')
         AND (v_item.quantity < 0.5 OR mod(v_item.quantity * 2, 1) <> 0) THEN
        RAISE EXCEPTION 'এই পণ্যের সর্বনিম্ন পরিমাণ ৫০০ গ্রাম এবং ৫০০ গ্রাম করে নিতে হবে।';
      END IF;
    END IF;
  $new$;
BEGIN
  FOREACH v_signature IN ARRAY ARRAY[
    'public.create_order_with_payment_atomic(text,text,text,text,numeric,numeric,jsonb,text)',
    'public.create_order_with_payment_atomic(text,text,text,text,numeric,numeric,jsonb,text,text)'
  ]
  LOOP
    v_definition := pg_catalog.pg_get_functiondef(v_signature::regprocedure);
    IF pg_catalog.position('v_product_unit text;' IN v_definition) = 0 THEN
      v_definition := pg_catalog.replace(v_definition, '  v_product_name text;', E'  v_product_name text;\n  v_product_unit text;');
    END IF;
    v_definition := pg_catalog.replace(
      v_definition,
      E'SELECT p.name, p.price\n      INTO v_product_name, v_unit_price',
      E'SELECT p.name, p.price, p.unit\n      INTO v_product_name, v_unit_price, v_product_unit'
    );
    IF pg_catalog.position(v_old_rules IN v_definition) = 0 THEN
      RAISE EXCEPTION 'Expected quantity validation block not found in %', v_signature;
    END IF;
    v_definition := pg_catalog.replace(v_definition, v_old_rules, v_new_rules);
    EXECUTE v_definition;
  END LOOP;
END;
$$;
