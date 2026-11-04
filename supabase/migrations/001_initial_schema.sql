-- ==============================================================================
-- TRIPSPLIT: Повна схема бази даних PostgreSQL (Supabase)
-- Міграція 001: Профілі, Друзі, Подорожі, Учасники та Політики безпеки (RLS)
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

-- 2. Таблиця профілів користувачів (публічні дані, розширення auth.users)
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

-- Індекси для швидкого пошуку користувачів
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Автоматичне оновлення updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Тригер: автоматичне створення профілю при реєстрації через Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  clean_username TEXT;
BEGIN
  clean_username := COALESCE(
    NEW.raw_user_meta_data->>'username',
    SPLIT_PART(NEW.email, '@', 1) || '_' || SUBSTRING(NEW.id::text, 1, 4)
  );

  INSERT INTO public.profiles (id, email, username, full_name, avatar_url, avatar_color)
  VALUES (
    NEW.id,
    NEW.email,
    clean_username,
    COALESCE(NEW.raw_user_meta_data->>'full_name', clean_username),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'avatar_color', '#10b981')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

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

CREATE INDEX IF NOT EXISTS idx_friendships_users ON public.friendships(user_id, friend_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON public.friendships(status);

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
  amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'UAH',
  exchange_rate_to_base NUMERIC(10, 4) NOT NULL DEFAULT 1.0,
  paid_by_member_id UUID NOT NULL REFERENCES public.trip_members(id) ON DELETE CASCADE,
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

-- ==============================================================================
-- 8. Безпека: Row Level Security (RLS) Політики
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;

-- Profiles: кожен авторизований може шукати користувачів, але редагувати лише свій
CREATE POLICY "Profiles are viewable by authenticated users"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id);

-- Friendships: бачити тільки свої зв'язки
CREATE POLICY "Users can view their friendships"
ON public.friendships FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can insert friendship requests"
ON public.friendships FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their friendships"
ON public.friendships FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can delete their friendships"
ON public.friendships FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- Trips: бачити тільки поїздки де ти є owner або member
CREATE POLICY "Users can view trips they belong to"
ON public.trips FOR SELECT
TO authenticated
USING (
  auth.uid() = owner_id OR
  EXISTS (
    SELECT 1 FROM public.trip_members
    WHERE public.trip_members.trip_id = public.trips.id
    AND public.trip_members.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create trips"
ON public.trips FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their trips"
ON public.trips FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their trips"
ON public.trips FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

