# TripSplit - Project Roadmap

## Phase 1: Foundation & Architecture Setup (Completed)
- [x] Technical specification & data models (`docs/SPEC.md`).
- [x] Project roadmap setup (`docs/ROADMAP.md`).
- [x] Initialize Vite + React + TypeScript + Tailwind CSS project structure.
- [x] Setup testing framework with Vitest.
- [x] Setup `.env.example`, `.gitignore`, and Git sync baseline.

## Phase 2: Core Domain Logic & Math Engine (Completed)
- [x] `src/domain/types.ts`: TypeScript interfaces and validation helpers.
- [x] `src/domain/calculator/splitEngine.ts`:
  - Equal split with deterministic penny remainder distribution.
  - Exact split with sum validation.
  - Percentage split with auto-normalization.
  - Weighted shares split.
- [x] `src/domain/calculator/balanceEngine.ts`:
  - Multi-currency conversion to base currency.
  - Net participant balance calculation.
- [x] `src/domain/calculator/settlementOptimizer.ts`:
  - Min-Cash-Flow graph algorithm for debt simplification.
- [x] Comprehensive unit test suite (`src/domain/__tests__/`) verifying all boundary cases and penny rounding.

## Phase 3: State Management & Offline Storage (Completed)
- [x] LocalStorage adapter with automated schema versioning.
- [x] Trip repository & store (`src/store/useTripStore.ts`).
- [x] Sample demo trip dataset for instant presentation ("Карпати: Драгобрат & Говерла" with multi-currency expenses).

## Phase 4: UI Shell & Mobile-First Navigation (Completed)
- [x] Responsive navigation bar and header with trip selector.
- [x] Trip Dashboard:
  - Total trip budget & spending overview.
  - Participant cards with individual net balance badges (+/-).
  - Quick actions ("Add Expense", "Settle Debt", "Export Report").
- [x] Expense List view with category icons, search, and filtering.

## Phase 5: Expense Creation & Interactive Split Modal (Completed)
- [x] Expense form: Title, Category, Amount, Currency, Payer.
- [x] Dynamic Split selector:
  - Tab 1: Equal (checkboxes for who participated).
  - Tab 2: Exact amounts.
  - Tab 3: Percentages (% sliders/inputs).
  - Tab 4: Shares (e.g. 1 share, 2 shares, days).
- [x] Live preview of how much each member owes before saving.

## Phase 6: Professor "Wow" Features (Completed)
- [x] **Interactive Debt Settlement Graph / Flowchart**: Visual representation of "Who pays whom" before vs after simplification (`MinCashFlowGraph.tsx`).
- [x] **Spending Analytics**: Category breakdown doughnut chart & timeline chart (`ExpensesAnalytics.tsx`).
- [x] **Exportable Trip Report**: Clean printable / downloadable summary (`ExportReportModal.tsx`).
- [x] **Quick Currency Converter** with live/cached rates (`CurrencyRatesModal.tsx`).

## Phase 7: Extended Travel Hub, Cloud Sync & AI (Completed)
- [x] **Interactive Itinerary Map** (`ItineraryMap.tsx`): Leaflet map integration with trip stops and day-by-day schedule.
- [x] **Shared Packing Checklist & Travel Vault** (`PackingTab.tsx`, `VaultTab.tsx`): Group gear assignment, tickets, and Wi-Fi access storage.
- [x] **Group Kitty & Smart Budget Planner** (`GroupKittyWidget.tsx`, `SmartBudgetPlanner.tsx`): Shared fund tracking and category limits.
- [x] **Supabase Cloud Backend & Friends Graph** (`001_initial_schema.sql`): PostgreSQL schema with RLS policies, user profiles, and QR trip sharing.
- [x] **Gemini AI Integration** (`aiTripGenerator.ts`, `receiptParser.ts`): Automated trip ideation and receipt parsing.