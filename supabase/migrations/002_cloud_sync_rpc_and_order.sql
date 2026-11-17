-- ==============================================================================
-- TRIPSPLIT: Міграція 002 — Сортування маршруту, Атомарна синхронізація (RPC) та Realtime
-- Виконується ПІСЛЯ 001_initial_schema.sql у Supabase SQL Editor
-- ==============================================================================

-- 1. Додаємо порядок зупинок для збереження оптимізованого маршруту дня
ALTER TABLE public.itinerary_items
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- 2. Атомарне збереження/оновлення повної подорожі з клієнта в одній транзакції
CREATE OR REPLACE FUNCTION public.upsert_full_trip(p_trip JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_trip_id UUID;
  v_exists BOOLEAN;
  v_member JSONB;
  v_member_id UUID;
  v_member_user_id UUID;
  v_keep_member_ids UUID[] := ARRAY[]::UUID[];
  v_exp JSONB;
  v_it JSONB;
  v_pk JSONB;
  v_v JSONB;
  v_s JSONB;
  v_paid_by TEXT;
  v_idx INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_trip_id := (p_trip->>'id')::UUID;

  SELECT EXISTS(SELECT 1 FROM public.trips WHERE id = v_trip_id) INTO v_exists;

  IF v_exists THEN
    IF NOT public.can_edit_trip(v_trip_id) THEN
      RAISE EXCEPTION 'Permission denied to edit trip %', v_trip_id;
    END IF;

    UPDATE public.trips
    SET
      name = COALESCE(NULLIF(TRIM(p_trip->>'name'), ''), name),
      destination = COALESCE(NULLIF(TRIM(p_trip->>'destination'), ''), destination),
      description = NULLIF(p_trip->>'description', ''),
      base_currency = COALESCE(NULLIF(p_trip->>'baseCurrency', ''), 'UAH'),
      start_date = NULLIF(p_trip->>'startDate', '')::DATE,
      end_date = NULLIF(p_trip->>'endDate', '')::DATE,
      budget = COALESCE(p_trip->'budget', '{}'::jsonb),
      group_kitty = COALESCE(p_trip->'groupKitty', '{"isEnabled": false, "contributions": []}'::jsonb),
      custom_exchange_rates = COALESCE(p_trip->'customExchangeRates', '{}'::jsonb),
      updated_at = NOW()
    WHERE id = v_trip_id;
  ELSE
    INSERT INTO public.trips (
      id,
      owner_id,
      name,
      destination,
      description,
      base_currency,
      start_date,
      end_date,
      budget,
      group_kitty,
      custom_exchange_rates
    ) VALUES (
      v_trip_id,
      v_uid,
      COALESCE(NULLIF(TRIM(p_trip->>'name'), ''), 'Нова подорож'),
      COALESCE(NULLIF(TRIM(p_trip->>'destination'), ''), 'Україна'),
      NULLIF(p_trip->>'description', ''),
      COALESCE(NULLIF(p_trip->>'baseCurrency', ''), 'UAH'),
      NULLIF(p_trip->>'startDate', '')::DATE,
      NULLIF(p_trip->>'endDate', '')::DATE,
      COALESCE(p_trip->'budget', '{}'::jsonb),
      COALESCE(p_trip->'groupKitty', '{"isEnabled": false, "contributions": []}'::jsonb),
      COALESCE(p_trip->'customExchangeRates', '{}'::jsonb)
    );
  END IF;

  -- Синхронізуємо учасників подорожі (participants -> trip_members)
  FOR v_member IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'participants', '[]'::jsonb))
  LOOP
    v_member_id := (v_member->>'id')::UUID;
    v_member_user_id := NULL;

    IF NULLIF(v_member->>'userId', '') IS NOT NULL THEN
      BEGIN
        SELECT id INTO v_member_user_id
        FROM public.profiles
        WHERE id = (v_member->>'userId')::UUID
        LIMIT 1;
      EXCEPTION WHEN others THEN
        v_member_user_id := NULL;
      END;
    END IF;

    INSERT INTO public.trip_members (
      id,
      trip_id,
      user_id,
      display_name,
      avatar_color,
      role,
      invite_status,
      card_number,
      bank_name,
      payment_link,
      iban
    ) VALUES (
      v_member_id,
      v_trip_id,
      v_member_user_id,
      COALESCE(NULLIF(TRIM(v_member->>'name'), ''), 'Учасник'),
      COALESCE(NULLIF(v_member->>'avatarColor', ''), '#10b981'),
      CASE WHEN v_member_user_id = v_uid THEN 'owner'::member_role ELSE 'editor'::member_role END,
      'accepted'::invite_status,
      NULLIF(v_member->>'cardNumber', ''),
      NULLIF(v_member->>'bankName', ''),
      NULLIF(v_member->>'paymentLink', ''),
      NULLIF(v_member->>'iban', '')
    )
    ON CONFLICT (id) DO UPDATE SET
      user_id = COALESCE(EXCLUDED.user_id, public.trip_members.user_id),
      display_name = EXCLUDED.display_name,
      avatar_color = EXCLUDED.avatar_color,
      card_number = EXCLUDED.card_number,
      bank_name = EXCLUDED.bank_name,
      payment_link = EXCLUDED.payment_link,
      iban = EXCLUDED.iban;

    v_keep_member_ids := array_append(v_keep_member_ids, v_member_id);
  END LOOP;

  -- Якщо жоден учасник ще не прив'язаний до власника, гарантуємо доступ власника через trips.owner_id (вже є)
  DELETE FROM public.trip_members
  WHERE trip_id = v_trip_id
    AND NOT (id = ANY(v_keep_member_ids));

  -- Синхронізуємо витрати
  DELETE FROM public.expenses WHERE trip_id = v_trip_id;
  FOR v_exp IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'expenses', '[]'::jsonb))
  LOOP
    v_paid_by := v_exp->>'paidById';
    INSERT INTO public.expenses (
      id,
      trip_id,
      title,
      category,
      amount,
      currency,
      exchange_rate_to_base,
      paid_by_member_id,
      paid_by_kitty,
      split_type,
      splits,
      date,
      notes,
      created_at
    ) VALUES (
      (v_exp->>'id')::UUID,
      v_trip_id,
      COALESCE(NULLIF(TRIM(v_exp->>'title'), ''), 'Витрата'),
      COALESCE(NULLIF(v_exp->>'category', ''), 'other'),
      GREATEST(0, COALESCE((v_exp->>'amount')::NUMERIC(12, 2), 0)),
      COALESCE(NULLIF(v_exp->>'currency', ''), 'UAH'),
      GREATEST(0.0001, COALESCE((v_exp->>'exchangeRateToBase')::NUMERIC(10, 4), 1)),
      CASE
        WHEN v_paid_by = 'kitty' OR NULLIF(v_paid_by, '') IS NULL THEN NULL
        WHEN (v_paid_by::UUID = ANY(v_keep_member_ids)) THEN v_paid_by::UUID
        ELSE NULL
      END,
      (v_paid_by = 'kitty'),
      COALESCE(NULLIF(v_exp->>'splitType', ''), 'equal'),
      COALESCE(v_exp->'splits', '[]'::jsonb),
      COALESCE(NULLIF(v_exp->>'date', '')::DATE, CURRENT_DATE),
      NULLIF(v_exp->>'notes', ''),
      COALESCE(NULLIF(v_exp->>'createdAt', '')::TIMESTAMPTZ, NOW())
    );
  END LOOP;

  -- Синхронізуємо маршрут
  DELETE FROM public.itinerary_items WHERE trip_id = v_trip_id;
  v_idx := 0;
  FOR v_it IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'itinerary', '[]'::jsonb))
  LOOP
    INSERT INTO public.itinerary_items (
      id,
      trip_id,
      day_number,
      time,
      title,
      location,
      lat,
      lng,
      notes,
      status,
      cost_estimate,
      sort_order
    ) VALUES (
      (v_it->>'id')::UUID,
      v_trip_id,
      GREATEST(1, COALESCE((v_it->>'dayNumber')::INTEGER, 1)),
      NULLIF(v_it->>'time', ''),
      COALESCE(NULLIF(TRIM(v_it->>'title'), ''), 'Активність'),
      NULLIF(v_it->>'location', ''),
      NULLIF(v_it->>'lat', '')::DOUBLE PRECISION,
      NULLIF(v_it->>'lng', '')::DOUBLE PRECISION,
      NULLIF(v_it->>'notes', ''),
      COALESCE(NULLIF(v_it->>'status', ''), 'planned'),
      NULLIF(v_it->>'costEstimate', '')::NUMERIC(12, 2),
      v_idx
    );
    v_idx := v_idx + 1;
  END LOOP;

  -- Синхронізуємо список речей
  DELETE FROM public.packing_items WHERE trip_id = v_trip_id;
  FOR v_pk IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'packingList', '[]'::jsonb))
  LOOP
    INSERT INTO public.packing_items (
      id,
      trip_id,
      title,
      category,
      is_group_item,
      assigned_to_member_id,
      is_packed
    ) VALUES (
      (v_pk->>'id')::UUID,
      v_trip_id,
      COALESCE(NULLIF(TRIM(v_pk->>'title'), ''), 'Річ'),
      COALESCE(NULLIF(v_pk->>'category', ''), 'other'),
      COALESCE((v_pk->>'isGroupItem')::BOOLEAN, false),
      CASE
        WHEN NULLIF(v_pk->>'assignedToParticipantId', '') IS NOT NULL
          AND ((v_pk->>'assignedToParticipantId')::UUID = ANY(v_keep_member_ids))
        THEN (v_pk->>'assignedToParticipantId')::UUID
        ELSE NULL
      END,
      COALESCE((v_pk->>'isPacked')::BOOLEAN, false)
    );
  END LOOP;

  -- Синхронізуємо Сейф
  DELETE FROM public.vault_items WHERE trip_id = v_trip_id;
  FOR v_v IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'vaultItems', '[]'::jsonb))
  LOOP
    INSERT INTO public.vault_items (
      id,
      trip_id,
      title,
      category,
      provider,
      confirmation_number,
      access_code,
      wifi_network,
      wifi_password,
      check_in_time,
      check_out_time,
      seat_details,
      address,
      url,
      contact_phone,
      notes,
      is_pinned,
      created_at,
      updated_at
    ) VALUES (
      (v_v->>'id')::UUID,
      v_trip_id,
      COALESCE(NULLIF(TRIM(v_v->>'title'), ''), 'Документ'),
      COALESCE(NULLIF(v_v->>'category', ''), 'links'),
      NULLIF(v_v->>'provider', ''),
      NULLIF(v_v->>'confirmationNumber', ''),
      NULLIF(v_v->>'accessCode', ''),
      NULLIF(v_v->>'wifiNetwork', ''),
      NULLIF(v_v->>'wifiPassword', ''),
      NULLIF(v_v->>'checkInTime', ''),
      NULLIF(v_v->>'checkOutTime', ''),
      NULLIF(v_v->>'seatDetails', ''),
      NULLIF(v_v->>'address', ''),
      NULLIF(v_v->>'url', ''),
      NULLIF(v_v->>'contactPhone', ''),
      NULLIF(v_v->>'notes', ''),
      COALESCE((v_v->>'isPinned')::BOOLEAN, false),
      COALESCE(NULLIF(v_v->>'createdAt', '')::TIMESTAMPTZ, NOW()),
      COALESCE(NULLIF(v_v->>'updatedAt', '')::TIMESTAMPTZ, NOW())
    );
  END LOOP;

  -- Синхронізуємо погашення боргів
  DELETE FROM public.settlements WHERE trip_id = v_trip_id;
  FOR v_s IN SELECT * FROM jsonb_array_elements(COALESCE(p_trip->'settlements', '[]'::jsonb))
  LOOP
    IF ((v_s->>'fromParticipantId')::UUID = ANY(v_keep_member_ids))
       AND ((v_s->>'toParticipantId')::UUID = ANY(v_keep_member_ids)) THEN
      INSERT INTO public.settlements (
        id,
        trip_id,
        from_member_id,
        to_member_id,
        amount,
        currency,
        date,
        notes
      ) VALUES (
        (v_s->>'id')::UUID,
        v_trip_id,
        (v_s->>'fromParticipantId')::UUID,
        (v_s->>'toParticipantId')::UUID,
        GREATEST(0, COALESCE((v_s->>'amount')::NUMERIC(12, 2), 0)),
        COALESCE(NULLIF(v_s->>'currency', ''), 'UAH'),
        COALESCE(NULLIF(v_s->>'date', '')::DATE, CURRENT_DATE),
        NULLIF(v_s->>'notes', '')
      );
    END IF;
  END LOOP;

  RETURN v_trip_id;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_full_trip(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_full_trip(JSONB) TO authenticated;

-- 3. Увімкнення Supabase Realtime для таблиць спільної роботи (ідемпотентно)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'trips',
    'trip_members',
    'expenses',
    'vault_items',
    'itinerary_items',
    'packing_items',
    'settlements'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN others THEN
      NULL;
    END;
  END LOOP;
END $$;
