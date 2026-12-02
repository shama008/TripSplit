# TripSplit — Group Travel & Financial OS

Вебзастосунок для спільного планування групових подорожей, маршрутів з інтерактивною мапою, чек-листів речей, цифрового сейфу бронювань та оптимізації взаєморозрахунків (Min-Cash-Flow).

## Основні можливості
- **Розумний поділ витрат**: рівними частками, точні суми, відсотки або частки/дні з точністю до копійки; мультивалютність (`UAH`, `EUR`, `USD`, `PLN`, `GBP`) і власні курси валют.
- **Оптимізація боргів (Min-Cash-Flow)**: граф переказів із мінімальною кількістю транзакцій, QR-код/IBAN/посилання на оплату (Monobank / Privat24) та аудит балансу учасника.
- **Групова каса (Group Kitty) та бюджет**: авансовий спільний фонд, ліміти бюджету, прогноз витрат (burn rate) та аналітика за категоріями.
- **Маршрут та інтерактивна мапа**: денний розклад, Leaflet + OpenStreetMap мапа, оптимізація порядку точок, експорт у Google Maps та `.ics` календар.
- **Чек-лист речей і Сейф подорожі (Vault)**: групове та особисте спорядження, квитки, Wi-Fi, коди доступу, екстрена SOS-картка та приватний режим приховування секретів.
- **Шеринг і автономність (PWA)**: миттєвий обмін поїздкою через URL (`#share=...`) і QR-код, JSON/CSV експорт-імпорт та повна робота офлайн через `localStorage` + Service Worker.
- **Хмарна синхронізація Supabase (опціонально)**: PostgreSQL + RLS, Email/Password та Google OAuth, друзі та оновлення в реальному часі.

## Стек
- React 19 + TypeScript (strict)
- Vite 6 + Tailwind CSS
- Vitest (113 unit-тестів)
- Leaflet + OpenStreetMap, QRCode, Lucide Icons
- Supabase JS (lazy-loaded) + Google Gemini AI (lazy-loaded, опціонально)

## Локальний запуск
```bash
npm install
npm run dev
```

Для підключення хмарної БД Supabase скопіюйте `.env.example` у `.env` та виконайте інструкцію з [`docs/SUPABASE_SETUP_GUIDE.md`](docs/SUPABASE_SETUP_GUIDE.md).

## Публікація (деплой на Render)
Репозиторій містить готовий Render Blueprint у [`render.yaml`](render.yaml). Покрокова інструкція розміщена в [`docs/RENDER_DEPLOY_GUIDE.md`](docs/RENDER_DEPLOY_GUIDE.md).

## Тести та збірка
```bash
npx tsc --noEmit
npm test -- --run
npm run build
```
