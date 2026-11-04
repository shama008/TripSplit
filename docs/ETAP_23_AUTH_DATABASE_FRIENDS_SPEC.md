# ЕТАП 23: Хмарна база даних, авторизація, особистий кабінет, система друзів та спільні подорожі

**Версія документації:** 1.0  
**Дата створення:** 4 Листопада 2026  
**Стек:** React 19 + TypeScript + Supabase (PostgreSQL 15, GoTrue Auth, Realtime)  
**Призначення:** Специфікація архітектури бази даних, системи автентифікації, профілів користувачів, соціального графу друзів та спільних поїздок у TripSplit.

---

## 1. Загальний огляд архітектури

Перехід від локального браузерного сховища (`LocalStorage`) до хмарного бекенду перетворює TripSplit із персонального калькулятора на **мультикористувацьку платформу для спільних подорожей компаній**.

### Ключові цілі етапу:
1. **Реєстрація та вхід (Auth)**: створення акаунту за email + пароль або Google OAuth.
2. **Особистий кабінет (User Profile Hub)**: керування ім'ям, унікальним нікнеймом (`@username`), аватаркою та постійними банківськими реквізитами (Monobank / Privat24 / IBAN).
3. **Система друзів (Friends System)**: пошук людей за нікнеймом/email, відправка запитів, прийняття/відхилення, список друзів.
4. **Спільні подорожі та запрошення (Trip Collaboration & Invites)**: можливість додати друга до поїздки в 1 клік зі списку контактів, вхідні запрошення, спільне редагування чеків та розкладу.
5. **Zero-downtime & Offline Fallback**: додаток працює автономно в офлайн-режимі (із локальною емуляцією акаунтів), а за наявності ключів Supabase у `.env` автоматично перемикається на живий PostgreSQL у хмарі.

---

## 2. Схема реляційної бази даних (PostgreSQL / Supabase)

### 2.1 Таблиця `public.profiles` (Профілі користувачів)
Зв'язана 1:1 з внутрішньою таблицею `auth.users` через зовнішній ключ:
```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL, -- наприклад @oleg_traveler
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  avatar_color TEXT DEFAULT '#10b981',
  
  -- Фінансові реквізити за замовчуванням
  bank_name TEXT,              -- напр. Monobank, ПриватБанк
  card_number TEXT,            -- 4441 .... .... ....
  payment_link TEXT,           -- https://send.monobank.ua/...
  iban TEXT,                   -- UA...
  
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.2 Таблиця `public.friendships` (Система друзів)
Зберігає дружні зв'язки між користувачами:
```sql
CREATE TYPE friendship_status AS ENUM ('pending', 'accepted', 'declined', 'blocked');

CREATE TABLE public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status friendship_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_friendship UNIQUE (user_id, friend_id)
);
```

### 2.3 Таблиця `public.trips` (Подорожі)
```sql
CREATE TABLE public.trips (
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
```

### 2.4 Таблиця `public.trip_members` (Учасники та запрошення)
Пов'язує подорож із зареєстрованими друзями або гостьовими учасниками:
```sql
CREATE TYPE member_role AS ENUM ('owner', 'editor', 'viewer');
CREATE TYPE invite_status AS ENUM ('accepted', 'pending', 'declined');

CREATE TABLE public.trip_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- може бути NULL якщо це друг без акаунту
  display_name TEXT NOT NULL,
  avatar_color TEXT DEFAULT '#8b5cf6',
  role member_role DEFAULT 'editor',
  invite_status invite_status DEFAULT 'accepted',
  
  -- Реквізити для конкретної подорожі (якщо переписані або для гостя)
  card_number TEXT,
  bank_name TEXT,
  payment_link TEXT,
  iban TEXT,
  
  joined_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.5 Таблиці доменних даних подорожі:
- `public.expenses`: витрати, суми, валюти, платники та розподіли часток (`splits JSONB`).
- `public.vault_items`: документи, квитки, паролі Wi-Fi та кейбокси.
- `public.itinerary_items`: зупинки маршруту, GPS-координати, дні розкладу.
- `public.packing_items`: спільні та індивідуальні речі чек-листа.
- `public.settlements`: зафіксовані погашення боргів.

---

## 3. Політики безпеки Row Level Security (RLS)

1. **Профілі (`profiles`)**:
   - `SELECT`: дозволено всім автентифікованим користувачам (для пошуку друзів).
   - `UPDATE`: користувач може оновлювати **тільки свій** профіль (`auth.uid() = id`).
2. **Дружба (`friendships`)**:
   - Користувач може бачити записи, де він є `user_id` або `friend_id`.
   - Запити на дружбу може створювати тільки авторизований користувач від свого імені.
3. **Подорожі (`trips`)**:
   - Доступ мають лише власник (`owner_id = auth.uid()`) та учасники зі статусом `'accepted'` у `trip_members`.

---

## 4. Поетапний план реалізації (Roadmap)

### Крок 1: Клієнтська інфраструктура та підключення Supabase
- Встановлення офіційної бібліотеки `@supabase/supabase-js`.
- Створення клієнта `src/lib/supabase.ts`.
- Додавання змінних середовища у `.env.example`:
  ```bash
  VITE_SUPABASE_URL=https://your-project.supabase.co
  VITE_SUPABASE_ANON_KEY=your-anon-key
  ```
- Створення готового файлу SQL-міграцій `supabase/migrations/001_initial_schema.sql` для розгортання в Supabase SQL Editor одним кліком.

### Крок 2: Шар авторизації (Auth Engine & Context)
- Створення `src/context/AuthContext.tsx`:
  - `user`: поточний користувач Supabase Auth.
  - `profile`: профіль із бази даних `public.profiles`.
  - Методи: `signUp(email, password, fullName, username)`, `signIn(email, password)`, `signOut()`, `updateProfile(data)`.
  - Режим емуляції для демо/розробки без активних ключів (щоб сайт працював одразу).
- Створення модального вікна авторизації `src/components/modals/AuthModal.tsx`:
  - Вкладка **Вхід** (Email, пароль).
  - Вкладка **Реєстрація** (Повне ім'я, бажаний нікнейм `@username`, Email, пароль).
  - Валідація нікнейму (лише латиниця, цифри, підкреслення).

### Крок 3: Особистий кабінет користувача (Profile Hub)
- Кнопка авторизації / профіль у шапці сайту ([`Navbar.tsx`](file:///Users/jeremi/TripSplit/src/components/Navbar.tsx)):
  - Якщо гість: акуратна кнопка «Увійти» / «Створити акаунт».
  - Якщо авторизований: клікабельний аватар користувача з бейджем нікнейму та випадаючим меню.
- Створення компонента `src/components/modals/UserProfileModal.tsx`:
  - Перегляд та редагування особистих даних.
  - **Банківські реквізити за замовчуванням** (номер картки Monobank/Приват, посилання на банку `send.monobank.ua`, IBAN). При додаванні в нову поїздку друзі автоматично бачитимуть ваші реквізити без потреби вводити їх знову.
  - Статистика користувача (кількість подорожей, друзів).

### Крок 4: Соціальний модуль та система друзів (Friends System)
- Створення сервісу `src/domain/friendsService.ts`:
  - `searchUsers(query: string)`: пошук зареєстрованих користувачів за нікнеймом або email.
  - `sendFriendRequest(friendId: string)`: надсилання запиту на дружбу.
  - `respondToFriendRequest(requestId: string, action: 'accept' | 'decline')`.
  - `getFriendsList()`: отримання списку підтверджених друзів із їхніми контактами та реквізитами.
- Створення вікна керування друзями `src/components/modals/FriendsModal.tsx`:
  - Вкладка «Мої друзі» з картками (аватар, ім'я, нікнейм, збережена картка для швидких розрахунків).
  - Вкладка «Пошук друзів» із миттєвим пошуком.
  - Вкладка «Запити» (вхідні сповіщення з кнопками «Прийняти» / «Відхилити»).

### Крок 5: Інтеграція запрошень у подорожі (Trip Collaboration)
- Оновлення діалогу додавання учасників у поїздку:
  - З'являється кнопка **«+ Додати зі списку друзів»**: одним кліком додаєте реального друга з його аватаркою та реквізитами.
  - Другу надходить сповіщення про запрошення в поїздку.
- Синхронізація подорожей:
  - Збереження поїздок користувача в таблиці `trips` та `trip_members`.
  - При вході користувач бачить усі свої поїздки (де він творець або учасник) на будь-якому пристрої!

