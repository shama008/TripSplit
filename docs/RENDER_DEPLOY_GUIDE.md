# Деплой TripSplit у відкритий інтернет на Render

У репозиторії вже підготовлено Blueprint-файл [`render.yaml`](../render.yaml), який автоматично налаштовує **Static Site** на Render, SPA-перенаправлення (`/* -> /index.html`), заголовки безпеки та правильне кешування PWA Service Worker.

---

## Крок 1. Публічний доступ або підключення GitHub
1. Увійдіть або зареєструйтесь на [https://dashboard.render.com](https://dashboard.render.com).
2. Якщо використовуєте власний GitHub-акаунт (`shama008/TripSplit`), видайте Render доступ до репозиторію (працює як із публічними, так і з приватними репозиторіями).

---

## Крок 2. Швидкий деплой через Blueprint (`render.yaml`)
1. У Render Dashboard натисніть **New + → Blueprint**.
2. Оберіть репозиторій **`shama008/TripSplit`** (гілка `main`).
3. Render автоматично підхопить [`render.yaml`](../render.yaml):
   - **Runtime:** Static Site
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `./dist`
   - **SPA Rewrite:** `/* -> /index.html`
4. У формі створення Blueprint заповніть змінні середовища:
   - `VITE_SUPABASE_URL` — Project URL із **Supabase → Settings → API** (або залиште порожнім, якщо хочете спершу запустити локальний/офлайн-режим).
   - `VITE_SUPABASE_ANON_KEY` — публічний `anon` або `sb_publishable_...` ключ із Supabase.
   - `VITE_GEMINI_API_KEY` — ключ Gemini AI (опціонально).
5. Натисніть **Apply** — через 1–2 хвилини Render видасть публічний HTTPS-адрес виду `https://tripsplit.onrender.com` (або схожий).

*(Альтернатива без Blueprint: **New + → Static Site** → підключіть `shama008/TripSplit`, Build Command `npm ci && npm run build`, Publish directory `dist`, у розділі **Redirects/Rewrites** додайте Rewrite `/* -> /index.html`, а змінні `VITE_*` додайте у вкладці **Environment**.)*

---

## Крок 3. Прописати публічний URL у Supabase Authentication
Щоб після відкриття публічного сайту працювали вхід через email/Google OAuth та редиректи:
1. Відкрийте **Supabase Dashboard → Authentication → URL Configuration**.
2. Вкажіть:
   - **Site URL**: ваш новий публічний домен, наприклад `https://tripsplit.onrender.com`
   - **Redirect URLs**: додайте:
     - `https://tripsplit.onrender.com/**`
     - `http://localhost:5173/**` (щоб не зламалася локальна розробка)

---

## Крок 4. Перевірка після запуску
Відкрийте ваш публічний `https://...onrender.com` у браузері та перевірте:
- завантаження сайту і перемикання вкладок (та оновлення сторінки F5 без помилки 404);
- створення поїздки, чеків, QR-коду оплати та шеринг через посилання `#share=...`;
- реєстрацію / вхід через Supabase та індикатор `Хмара ✓` у шапці сайту (якщо підключені ключі Supabase).
