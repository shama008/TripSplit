# TripSplit - Technical Specification (SPEC)

## 1. Project Overview
TripSplit is a modern, responsive, mobile-first web application designed for travelers, roommates, and groups to seamlessly track travel expenses, manage shared budgets, settle debts efficiently, and maintain trip itineraries.

## 2. Core Architectural Principles
- **Decoupled Business Logic**: Expense calculations, split algorithms, and debt settlement logic are isolated in pure TypeScript modules (`src/domain/`), completely independent of React or any UI framework.
- **Strict Typing**: No `any` types. Comprehensive TypeScript models for all domain entities.
- **Deterministic Math & Rounding**: Penny-accurate rounding algorithm to avoid fractional discrepancy (e.g., $100 / 3 = 33.34 + 33.33 + 33.33$).
- **Offline-First & Local Storage**: Data persistence via `localStorage` with export/import capabilities (JSON / CSV).
- **Comprehensive Unit Testing**: All core calculation modules are verified via Vitest.

---

## 3. Domain Data Models

### 3.1 Currency
```typescript
export type CurrencyCode = 'USD' | 'EUR' | 'UAH' | 'PLN' | 'GBP' | string;

export interface CurrencyRate {
  code: CurrencyCode;
  rateToBase: number; // e.g. 1 EUR = 1.08 USD, or 1 USD = 41.5 UAH
}
```

### 3.2 Participant
```typescript
export interface Participant {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  color?: string; // For badges and charts
}
```

### 3.3 Expense Categories
```typescript
export type ExpenseCategory =
  | 'accommodation'
  | 'food_drinks'
  | 'transport'
  | 'entertainment'
  | 'shopping'
  | 'services'
  | 'other';
```

### 3.4 Split Types & Split Allocations
```typescript
export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

export interface SplitAllocation {
  participantId: string;
  amount: number;       // Final calculated amount in expense currency
  specifiedValue?: number; // Raw entered value (percentage, share units, or exact)
}
```

### 3.5 Expense
```typescript
export interface Expense {
  id: string;
  tripId: string;
  title: string;
  category: ExpenseCategory;
  amount: number; // In expense currency
  currency: CurrencyCode;
  exchangeRateToBase: number; // Rate at time of expense
  paidById: string; // Participant who paid
  splitType: SplitType;
  splits: SplitAllocation[];
  date: string; // ISO 8601
  notes?: string;
  receiptUrl?: string;
}
```

### 3.6 Settlement / Payment Transaction
```typescript
export interface SettlementPayment {
  id: string;
  tripId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency: CurrencyCode;
  date: string;
  notes?: string;
}
```

### 3.7 Trip
```typescript
export interface Trip {
  id: string;
  name: string;
  description?: string;
  coverImage?: string;
  baseCurrency: CurrencyCode;
  startDate?: string;
  endDate?: string;
  participants: Participant[];
  expenses: Expense[];
  settlements: SettlementPayment[];
  createdAt: string;
  updatedAt: string;
}
```

---

## 4. Calculation Engine & Algorithms

### 4.1 Split Calculation (`calculateSplits`)
Given total expense amount $A$ and participants:
1. **Equal**: Each participant pays $A / N$. Penny remainder is distributed deterministically to first $R$ cents.
2. **Exact**: Sum of parts $\sum a_i$ must equal $A$.
3. **Percentage**: $\sum p_i = 100\%$. Participant amount $= (A \times p_i) / 100$. Remainder penny adjusted to highest percentage share.
4. **Shares**: Given weights $w_i$, total weight $W = \sum w_i$. Participant amount $= (A \times w_i) / W$ with penny remainder distribution.

### 4.2 Net Balance Calculation
For each participant $p$:
$$\text{Net Balance}(p) = \text{Total Paid by } p - \text{Total Owed by } p + \text{Settlements Paid} - \text{Settlements Received}$$
- Positive balance: Participant is owed money (creditor).
- Negative balance: Participant owes money (debtor).
- Zero balance: Settled.

### 4.3 Min-Cash-Flow Algorithm (Debt Simplification)
Instead of pairwise debts ($O(N^2)$ transactions), greedy debt simplification computes:
1. Calculate net balance for each participant.
2. Separate into Debtor list (negative net balances) and Creditor list (positive net balances).
3. Match maximum debtor with maximum creditor:
   - Settle $\min(|\text{debtor\_balance}|, \text{creditor\_balance})$.
   - Update balances and repeat until all balances reach 0.
4. Reduces transactions to at most $N - 1$, saving fees and mental overhead.

---

## 5. Technology Stack
- **Runtime & Bundler**: Vite 6+
- **Language**: TypeScript 5+ (Strict mode)
- **UI Framework**: React 19 / 18
- **Styling**: Tailwind CSS + Lucide Icons
- **Unit Testing**: Vitest
- **Storage**: Browser LocalStorage with Export/Import JSON/CSV
- **Analytics/Charts**: Chart.js / Recharts or custom SVG visualizations

