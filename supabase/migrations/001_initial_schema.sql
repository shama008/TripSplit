-- ==============================================================================
-- TRIPSPLIT: Повна схема бази даних PostgreSQL (Supabase) — Hardened v2
-- Міграція 001: Профілі, Друзі, Подорожі, Учасники, Витрати, Сейф, Маршрут, RLS
-- ==============================================================================

-- 1. Створення ENUM типів
DO $$ BEGIN
  CREATE TYPE friendship_status AS ENUM ('pending', 'accepted', 'declined', 'blocked');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE member_role AS ENUM ('owner', 'editor', 'viewer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE invite_status AS ENUM ('accepted', 'pending', 'declined');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Таблиця профілів користувачів (розширення auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  avatar_color TEXT DEFAULT '#10b981',
  bank_name TEXT,
  card_number TEXT,
  payment_link TEXT,
  iban TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Автоматичне оновлення updated_at (із безпечним search_path)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_profiles_updated_at ON public.profiles;
CREATE TRIGGER trigger_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Тригер: автоматичне створення профілю при реєстрації (SECURITY DEFINER + search_path)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  raw_username TEXT;
  clean_username TEXT;
  final_username TEXT;
BEGIN
  raw_username := COALESCE(
    NEW.raw_user_meta_data->>'username',
    SPLIT_PART(NEW.email, '@', 1)
  );
  clean_username := LOWER(REGEXP_REPLACE(raw_username, '[^a-zA-Z0-9_]', '', 'g'));
  IF LENGTH(clean_username) < 3 THEN
    clean_username := 'user_' || SUBSTRING(NEW.id::text, 1, 6);
  END IF;

  final_username := clean_username;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) THEN
    final_username := clean_username || '_' || SUBSTRING(NEW.id::text, 1, 4);
  END IF;

  INSERT INTO public.profiles (id, email, username, full_name, avatar_url, avatar_color)
  VALUES (
    NEW.id,
    NEW.email,
    final_username,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), final_username),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'avatar_color', '#10b981')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Таблиця дружби (соціальний граф)
CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status friendship_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_friendship UNIQUE (user_id, friend_id),
  CONSTRAINT self_friendship_check CHECK (user_id != friend_id)
);

-- Гарантуємо унікальність дружби незалежно від напрямку (A->B та B->A не можуть співіснувати)
CREATE UNIQUE INDEX IF NOT EXISTS idx_friendships_unique_pair
ON public.friendships (LEAST(user_id, friend_id), GREATEST(user_id, friend_id));

CREATE INDEX IF NOT EXISTS idx_friendships_users ON public.friendships(user_id, friend_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON public.friendships(status);

DROP TRIGGER IF EXISTS trigger_friendships_updated_at ON public.friendships;
CREATE TRIGGER trigger_friendships_updated_at
BEFORE UPDATE ON public.friendships
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Таблиця подорожей (Trips)
CREATE TABLE IF NOT EXISTS public.trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  destination TEXT NOT NULL,
  description TEXT,
  base_currency TEXT NOT NULL DEFAULT 'UAH',
  start_date DATE,
  end_date DATE,
  budget JSONB DEFAULT '{}'::jsonb,
  group_kitty JSONB DEFAULT '{"isEnabled": false, "contributions": []}'::jsonb,
  custom_exchange_rates JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trips_owner ON public.trips(owner_id);

DROP TRIGGER IF EXISTS trigger_trips_updated_at ON public.trips;
CREATE TRIGGER trigger_trips_updated_at
BEFORE UPDATE ON public.trips
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Таблиця учасників подорожі (Trip Members)
CREATE TABLE IF NOT EXISTS public.trip_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT DEFAULT '#8b5cf6',
  role member_role DEFAULT 'editor',
  invite_status invite_status DEFAULT 'accepted',
  card_number TEXT,
  bank_name TEXT,
  payment_link TEXT,
  iban TEXT,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_trip_user UNIQUE (trip_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_trip_members_trip ON public.trip_members(trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_members_user ON public.trip_members(user_id);

-- 6. Таблиця витрат (Expenses)
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'UAH',
  exchange_rate_to_base NUMERIC(10, 4) NOT NULL DEFAULT 1.0 CHECK (exchange_rate_to_base > 0),
  paid_by_member_id UUID REFERENCES public.trip_members(id) ON DELETE SET NULL,
  paid_by_kitty BOOLEAN NOT NULL DEFAULT false,
  split_type TEXT NOT NULL DEFAULT 'equal',
  splits JSONB NOT NULL DEFAULT '[]'::jsonb,
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_trip ON public.expenses(trip_id);

-- 7. Таблиця сейфу документів, квитків та кодів (Vault Items)
CREATE TABLE IF NOT EXISTS public.vault_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  provider TEXT,
  confirmation_number TEXT,
  access_code TEXT,
  wifi_network TEXT,
  wifi_password TEXT,
  check_in_time TEXT,
  check_out_time TEXT,
  seat_details TEXT,
  address TEXT,
  url TEXT,
  contact_phone TEXT,
  notes TEXT,
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_items_trip ON public.vault_items(trip_id);

-- 8. Таблиці маршруту, речей та розрахунків
CREATE TABLE IF NOT EXISTS public.itinerary_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL DEFAULT 1 CHECK (day_number >= 1),
  time TEXT,
  title TEXT NOT NULL,
  location TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  cost_estimate NUMERIC(12, 2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_itinerary_trip ON public.itinerary_items(trip_id);

CREATE TABLE IF NOT EXISTS public.packing_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  is_group_item BOOLEAN NOT NULL DEFAULT false,
  assigned_to_member_id UUID REFERENCES public.trip_members(id) ON DELETE SET NULL,
  is_packed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_packing_trip ON public.packing_items(trip_id);

CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  from_member_id UUID NOT NULL REFERENCES public.trip_members(id) ON DELETE CASCADE,
  to_member_id UUID NOT NULL REFERENCES public.trip_members(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'UAH',
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_settlements_trip ON public.settlements(trip_id);

-- ==============================================================================
-- 9. SECURITY DEFINER хелпери (без рекурсії RLS та з безпечним search_path)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_trip_owner(p_trip_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trips
    WHERE id = p_trip_id AND owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_trip_member(p_trip_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_trip_owner(p_trip_id) OR EXISTS (
    SELECT 1 FROM public.trip_members
    WHERE trip_id = p_trip_id
      AND user_id = auth.uid()
      AND invite_status = 'accepted'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_trip(p_trip_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_trip_owner(p_trip_id) OR EXISTS (
    SELECT 1 FROM public.trip_members
    WHERE trip_id = p_trip_id
      AND user_id = auth.uid()
      AND invite_status = 'accepted'
      AND role IN ('owner', 'editor')
  );
$$;

-- Безпечна перевірка доступності нікнейму для сторінки реєстрації (не розкриває інших даних)
CREATE OR REPLACE FUNCTION public.is_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE username = LOWER(REGEXP_REPLACE(COALESCE(p_username, ''), '[^a-zA-Z0-9_]', '', 'g'))
  );
$$;

-- Безпечний пошук користувачів (НІКОЛИ не повертає email, card_number, iban чи payment_link)
CREATE OR REPLACE FUNCTION public.search_public_profiles(p_query TEXT)
RETURNS TABLE (
  id UUID,
  username TEXT,
  full_name TEXT,
  avatar_color TEXT,
  avatar_url TEXT,
  bio TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  clean_q TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  clean_q := LOWER(REGEXP_REPLACE(COALESCE(p_query, ''), '[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_\s-]', '', 'g'));
  IF LENGTH(TRIM(clean_q)) < 2 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.id, p.username, p.full_name, p.avatar_color, p.avatar_url, p.bio
  FROM public.profiles p
  WHERE p.id <> auth.uid()
    AND (p.username ILIKE '%' || clean_q || '%' OR p.full_name ILIKE '%' || clean_q || '%')
  LIMIT 10;
END;
$$;

-- Безпечне отримання вхідних запитів у друзі
CREATE OR REPLACE FUNCTION public.get_pending_friend_requests()
RETURNS TABLE (
  request_id UUID,
  sender_id UUID,
  username TEXT,
  full_name TEXT,
  avatar_color TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT f.id, p.id, p.username, p.full_name, p.avatar_color, p.avatar_url, p.bio, f.created_at
  FROM public.friendships f
  JOIN public.profiles p ON p.id = f.user_id
  WHERE f.friend_id = auth.uid()
    AND f.status = 'pending'
  ORDER BY f.created_at DESC;
$$;

-- ==============================================================================
-- 10. Безпека: Row Level Security (RLS) Політики
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;

-- Profiles: лише власний профіль або прийняті друзі (пошук сторонніх іде виключно через RPC search_public_profiles)
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Users can view own and accepted friends profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id OR
  EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE f.status = 'accepted'
      AND (
        (f.user_id = auth.uid() AND f.friend_id = public.profiles.id) OR
        (f.friend_id = auth.uid() AND f.user_id = public.profiles.id)
      )
  )
);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Friendships: чіткий розподіл ролей (прийняти/відхилити може ТІЛЬКИ отримувач запиту friend_id)
DROP POLICY IF EXISTS "Users can view their friendships" ON public.friendships;
CREATE POLICY "Users can view their friendships"
ON public.friendships FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR auth.uid() = friend_id);

DROP POLICY IF EXISTS "Users can insert friendship requests" ON public.friendships;
CREATE POLICY "Users can insert friendship requests"
ON public.friendships FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND user_id <> friend_id
  AND status = 'pending'
);

DROP POLICY IF EXISTS "Users can update their friendships" ON public.friendships;
CREATE POLICY "Recipients can respond to incoming friend requests"
ON public.friendships FOR UPDATE
TO authenticated
USING (auth.uid() = friend_id AND status = 'pending')
WITH CHECK (auth.uid() = friend_id AND status IN ('accepted', 'declined'));

DROP POLICY IF EXISTS "Users can delete their friendships" ON public.friendships;
CREATE POLICY "Users can delete their friendships"
ON public.friendships FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- Trips
DROP POLICY IF EXISTS "Users can view trips they belong to" ON public.trips;
CREATE POLICY "Users can view trips they belong to"
ON public.trips FOR SELECT
TO authenticated
USING (public.is_trip_member(id));

DROP POLICY IF EXISTS "Users can create trips" ON public.trips;
CREATE POLICY "Users can create trips"
ON public.trips FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owners can update their trips" ON public.trips;
CREATE POLICY "Owners and editors can update trips"
ON public.trips FOR UPDATE
TO authenticated
USING (public.can_edit_trip(id))
WITH CHECK (public.can_edit_trip(id));

DROP POLICY IF EXISTS "Owners can delete their trips" ON public.trips;
CREATE POLICY "Owners can delete their trips"
ON public.trips FOR DELETE
TO authenticated
USING (public.is_trip_owner(id));

-- Trip Members
CREATE POLICY "Members can view trip roster"
ON public.trip_members FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id) OR user_id = auth.uid());

CREATE POLICY "Owners and editors can add trip members"
ON public.trip_members FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Owners can manage or invitees can accept membership"
ON public.trip_members FOR UPDATE
TO authenticated
USING (public.is_trip_owner(trip_id) OR user_id = auth.uid())
WITH CHECK (public.is_trip_owner(trip_id) OR user_id = auth.uid());

CREATE POLICY "Owners can remove trip members"
ON public.trip_members FOR DELETE
TO authenticated
USING (public.is_trip_owner(trip_id) OR user_id = auth.uid());

-- Expenses
CREATE POLICY "Trip members can view expenses"
ON public.expenses FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id));

CREATE POLICY "Trip editors can insert expenses"
ON public.expenses FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can update expenses"
ON public.expenses FOR UPDATE
TO authenticated
USING (public.can_edit_trip(trip_id))
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can delete expenses"
ON public.expenses FOR DELETE
TO authenticated
USING (public.can_edit_trip(trip_id));

-- Vault Items (лише прийняті учасники поїздки)
CREATE POLICY "Trip members can view vault items"
ON public.vault_items FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id));

CREATE POLICY "Trip editors can manage vault items"
ON public.vault_items FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can update vault items"
ON public.vault_items FOR UPDATE
TO authenticated
USING (public.can_edit_trip(trip_id))
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can delete vault items"
ON public.vault_items FOR DELETE
TO authenticated
USING (public.can_edit_trip(trip_id));

-- Itinerary Items
CREATE POLICY "Trip members can view itinerary"
ON public.itinerary_items FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id));

CREATE POLICY "Trip editors can insert itinerary"
ON public.itinerary_items FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can update itinerary"
ON public.itinerary_items FOR UPDATE
TO authenticated
USING (public.can_edit_trip(trip_id))
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can delete itinerary"
ON public.itinerary_items FOR DELETE
TO authenticated
USING (public.can_edit_trip(trip_id));

-- Packing Items
CREATE POLICY "Trip members can view packing list"
ON public.packing_items FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id));

CREATE POLICY "Trip editors can insert packing items"
ON public.packing_items FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can update packing items"
ON public.packing_items FOR UPDATE
TO authenticated
USING (public.can_edit_trip(trip_id))
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can delete packing items"
ON public.packing_items FOR DELETE
TO authenticated
USING (public.can_edit_trip(trip_id));

-- Settlements
CREATE POLICY "Trip members can view settlements"
ON public.settlements FOR SELECT
TO authenticated
USING (public.is_trip_member(trip_id));

CREATE POLICY "Trip editors can insert settlements"
ON public.settlements FOR INSERT
TO authenticated
WITH CHECK (public.can_edit_trip(trip_id));

CREATE POLICY "Trip editors can delete settlements"
ON public.settlements FOR DELETE
TO authenticated
USING (public.can_edit_trip(trip_id));
