# TripSplit - Project Roadmap

## Phase 1: Foundation & Architecture Setup (Current)
- [x] Technical specification & data models (`docs/SPEC.md`).
- [x] Project roadmap setup (`docs/ROADMAP.md`).
- [ ] Initialize Vite + React + TypeScript + Tailwind CSS project structure.
- [ ] Setup testing framework with Vitest.
- [ ] Setup `.env.example`, `.gitignore`, and Git sync baseline.

## Phase 2: Core Domain Logic & Math Engine (High Academic Value)
- [ ] `src/domain/models/`: TypeScript interfaces and validation helpers.
- [ ] `src/domain/calculator/splitEngine.ts`:
  - Equal split with deterministic penny remainder distribution.
  - Exact split with sum validation.
  - Percentage split with auto-normalization.
  - Weighted shares split.
- [ ] `src/domain/calculator/balanceEngine.ts`:
  - Multi-currency conversion to base currency.
  - Net participant balance calculation.
- [ ] `src/domain/calculator/settlementOptimizer.ts`:
  - Min-Cash-Flow graph algorithm for debt simplification.
- [ ] Comprehensive unit test suite (`src/domain/__tests__/`) verifying all boundary cases and penny rounding.

## Phase 3: State Management & Offline Storage
- [ ] LocalStorage adapter with automated schema versioning.
- [ ] Trip repository & store (`src/store/tripStore.ts`).
- [ ] Sample demo trip dataset for instant presentation (e.g., "Carpathians Weekend Adventure" with multi-currency expenses).

## Phase 4: UI Shell & Mobile-First Navigation
- [ ] Responsive navigation bar and header with trip selector.
- [ ] Trip Dashboard:
  - Total trip budget & spending overview.
  - Participant cards with individual net balance badges (+/-).
  - Quick actions ("Add Expense", "Settle Debt", "Export Report").
- [ ] Expense List view with category icons, search, and filtering.

## Phase 5: Expense Creation & Interactive Split Modal
- [ ] Expense form: Title, Category, Amount, Currency, Payer.
- [ ] Dynamic Split selector:
  - Tab 1: Equal (checkboxes for who participated).
  - Tab 2: Exact amounts.
  - Tab 3: Percentages (% sliders/inputs).
  - Tab 4: Shares (e.g. 1 share, 2 shares, days).
- [ ] Live preview of how much each member owes before saving.

## Phase 6: Professor "Wow" Features
- [ ] **Interactive Debt Settlement Graph / Flowchart**: Visual representation of "Who pays whom" before vs after simplification.
- [ ] **Spending Analytics**: Category breakdown doughnut chart & timeline chart.
- [ ] **Exportable Trip Report**: Clean printable / downloadable summary (PDF / CSV / JSON).
- [ ] **Quick Currency Converter** with live/cached rates.

