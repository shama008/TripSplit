# Підключення Supabase (PostgreSQL + Auth + Realtime) до TripSplit

Ця інструкція пояснює, як за 5 хвилин перевести TripSplit із локального режиму (`localStorage`) у хмарну базу даних **Supabase** із синхронізацією між пристроями та друзями.

---

## Крок 1. Створення проєкту на Supabase
1. Зареєструйся або увійди на [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Натисни **New project**, задай назву `TripSplit`, пароль БД та регіон (найближчий до України — напр. `eu-central-1` / Frankfurt).
3. Після створення відкрий **Project Settings → API** та скопіюй:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

---

## Крок 2. Застосування SQL-міграцій
У бічному меню Supabase відкрий **SQL Editor → New query** та послідовно виконай **два файли**:
1. Вміст [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) — створює таблиці (`profiles`, `friendships`, `trips`, `trip_members`, `expenses`, `vault_items`, `itinerary_items`, `packing_items`, `settlements`), RLS-політики та RPC-функції пошуку/друзів.
2. Вміст [`supabase/migrations/002_cloud_sync_rpc_and_order.sql`](../supabase/migrations/002_cloud_sync_rpc_and_order.sql) — додає `sort_order` для маршруту, атомарну транзакційну функцію `upsert_full_trip(JSONB)` та публікацію `supabase_realtime`.

---

## Крок 3. Налаштування Authentication (Вхід / Google OAuth)
У Supabase Dashboard відкрий **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:5173` (для локальної розробки; після деплою замінити на домен Render, напр. `https://tripsplit.onrender.com`).
- **Redirect URLs**: додай `http://localhost:5173/**` і свій продакшн-домен `https://*.onrender.com/**`.
- За бажанням у **Authentication → Providers → Google** увімкни Google OAuth (Client ID + Secret із Google Cloud Console).

---

## Крок 4. Прописати ключі у `.env` (локально)
Створи файл `.env` у корені проєкту (на базі `.env.example`, файл `.env` уже додано до `.gitignore`):

```env
VITE_SUPABASE_URL=https://ТВОЯ-АДРЕСА.supabase.co
VITE_SUPABASE_ANON_KEY=твій_anon_key
VITE_GEMINI_API_KEY=
```

Перезапусти `npm run dev`. У шапці сайту статус зміниться на хмарну синхронізацію щойно ти увійдеш або зареєструєшся!
