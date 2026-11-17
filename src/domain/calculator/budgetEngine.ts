import { Trip, ExpenseCategory } from '../types';
import { calculateTotalTripSpending } from './balanceEngine';

export type BurnStatus = 'under_budget' | 'on_track' | 'warning' | 'critical';

export interface BurnDownPoint {
  dayNumber: number;
  dayLabel: string;
  idealRemaining: number;
  actualRemaining?: number;
}

export interface CategoryBudgetAnalysis {
  category: ExpenseCategory;
  spent: number;
  budgetCap?: number;
  percentOfCap?: number;
  percentOfTotalSpent: number;
}

export interface BudgetSummary {
  hasBudget: boolean;
  totalBudget: number;
  totalSpent: number;
  remainingBudget: number;
  budgetUsedPercent: number;
  tripDurationDays: number;
  daysElapsed: number;
  plannedDailyRate: number;
  actualDailyBurnRate: number;
  burnPaceRatio: number;
  burnStatus: BurnStatus;
  burnStatusLabel: string;
  projectedTotalSpending: number;
  projectedOverUnder: number;
  perPersonBudget: number;
  perPersonSpent: number;
  burnDownChartPoints: BurnDownPoint[];
  categoryAnalysis: CategoryBudgetAnalysis[];
}

/**
 * Calculates trip duration in days from start/end dates or itinerary day numbers
 */
export function calculateTripDurationDays(trip: Trip): number {
  if (trip.startDate && trip.endDate) {
    const start = new Date(trip.startDate);
    const end = new Date(trip.endDate);
    const diffMs = end.getTime() - start.getTime();
    if (!isNaN(diffMs) && diffMs >= 0) {
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1;
      if (diffDays > 0) return Math.min(365, diffDays);
    }
  }

  // Fallback to max day in itinerary
  if (trip.itinerary && trip.itinerary.length > 0) {
    const maxDay = Math.max(...trip.itinerary.map((i) => i.dayNumber));
    if (maxDay > 0) return Math.min(365, maxDay);
  }

  return 3; // Default reasonable trip duration
}

/**
 * Calculates days elapsed based on trip date span (from startDate to last expense date)
 * or number of distinct active spending days when startDate is unavailable.
 */
export function calculateDaysElapsed(trip: Trip, totalDuration: number): number {
  if (trip.expenses.length === 0) return 1;

  const dates = Array.from(new Set(trip.expenses.map((e) => e.date).filter(Boolean))).sort();
  if (dates.length === 0) return 1;

  if (trip.startDate) {
    const startMs = new Date(trip.startDate).getTime();
    const lastExpMs = new Date(dates[dates.length - 1]).getTime();
    if (!isNaN(startMs) && !isNaN(lastExpMs) && lastExpMs >= startMs) {
      const spanDays = Math.floor((lastExpMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
      return Math.min(totalDuration, Math.max(1, spanDays));
    }
  }

  return Math.min(totalDuration, Math.max(1, dates.length));
}

/**
 * Main budget & burn-rate calculation engine
 */
export function calculateBudgetSummary(trip: Trip): BudgetSummary {
  const totalSpent = calculateTotalTripSpending(trip.expenses);
  const totalBudget = trip.budget?.totalBudget || 0;
  const hasBudget = totalBudget > 0;

  const tripDurationDays = calculateTripDurationDays(trip);
  const daysElapsed = calculateDaysElapsed(trip, tripDurationDays);

  const remainingBudget = totalBudget - totalSpent;
  const budgetUsedPercent = hasBudget ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const plannedDailyRate = hasBudget
    ? Math.round((trip.budget?.dailyBudgetLimit || totalBudget / tripDurationDays) * 100) / 100
    : 0;

  const actualDailyBurnRate = Math.round((totalSpent / daysElapsed) * 100) / 100;

  // Burn pace ratio: actual rate / planned rate
  const burnPaceRatio = plannedDailyRate > 0
    ? Math.round((actualDailyBurnRate / plannedDailyRate) * 100) / 100
    : 1;

  // Determine Burn status
  let burnStatus: BurnStatus = 'on_track';
  let burnStatusLabel = 'В межах плану';

  if (!hasBudget) {
    burnStatus = 'on_track';
    burnStatusLabel = 'Бюджет не встановлено';
  } else if (remainingBudget < 0 || burnPaceRatio > 1.25) {
    burnStatus = 'critical';
    const overPct = Math.round((burnPaceRatio - 1) * 100);
    burnStatusLabel = remainingBudget < 0
      ? 'Перевищення ліміту бюджету!'
      : `Критична перевитрата (+${overPct}% від норми)`;
  } else if (burnPaceRatio > 1.05) {
    burnStatus = 'warning';
    const overPct = Math.round((burnPaceRatio - 1) * 100);
    burnStatusLabel = `Помірне прискорення витрат (+${overPct}%)`;
  } else if (burnPaceRatio < 0.9) {
    burnStatus = 'under_budget';
    const underPct = Math.round((1 - burnPaceRatio) * 100);
    burnStatusLabel = `Економний темп (-${underPct}% від плану)`;
  } else {
    burnStatus = 'on_track';
    burnStatusLabel = 'Оптимальний темп (в межах плану)';
  }

  const projectedTotalSpending = Math.round(actualDailyBurnRate * tripDurationDays);
  const projectedOverUnder = hasBudget ? projectedTotalSpending - totalBudget : 0;

  const participantCount = Math.max(1, trip.participants.length);
  const perPersonBudget = hasBudget ? Math.round(totalBudget / participantCount) : 0;
  const perPersonSpent = Math.round(totalSpent / participantCount);

  // Category breakdown
  const categoryMap: Record<ExpenseCategory, number> = {
    accommodation: 0,
    food_drinks: 0,
    transport: 0,
    entertainment: 0,
    shopping: 0,
    services: 0,
    other: 0,
  };

  trip.expenses.forEach((e) => {
    const amountInBase = e.amount * (e.exchangeRateToBase || 1);
    categoryMap[e.category] = (categoryMap[e.category] || 0) + amountInBase;
  });

  const categoryAnalysis: CategoryBudgetAnalysis[] = (
    Object.keys(categoryMap) as ExpenseCategory[]
  ).map((cat) => {
    const spent = Math.round(categoryMap[cat]);
    const budgetCap = trip.budget?.categoryBudgets?.[cat];
    const percentOfCap = budgetCap && budgetCap > 0
      ? Math.round((spent / budgetCap) * 100)
      : undefined;
    const percentOfTotalSpent = totalSpent > 0
      ? Math.round((spent / totalSpent) * 100)
      : 0;

    return {
      category: cat,
      spent,
      budgetCap,
      percentOfCap,
      percentOfTotalSpent,
    };
  }).filter((c) => c.spent > 0 || (c.budgetCap && c.budgetCap > 0));

  // Generate Burn-down Chart Points (Day 0 to Day N) using actual expense dates
  const burnDownChartPoints: BurnDownPoint[] = [];
  const idealStep = hasBudget ? totalBudget / tripDurationDays : 0;

  // Map actual expenses onto trip day index 1..daysElapsed
  const spendByDay: Record<number, number> = {};
  const startMs = trip.startDate ? new Date(trip.startDate).getTime() : NaN;
  const uniqueDates = Array.from(new Set(trip.expenses.map((e) => e.date).filter(Boolean))).sort();

  for (const exp of trip.expenses) {
    const amountInBase = exp.amount * (exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1);
    let dayIdx = 1;
    if (!isNaN(startMs) && exp.date) {
      const expMs = new Date(exp.date).getTime();
      if (!isNaN(expMs)) {
        const diff = Math.floor((expMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
        dayIdx = Math.min(daysElapsed, Math.max(1, diff));
      }
    } else if (exp.date) {
      const idx = uniqueDates.indexOf(exp.date);
      dayIdx = idx !== -1 ? Math.min(daysElapsed, idx + 1) : 1;
    }
    spendByDay[dayIdx] = (spendByDay[dayIdx] || 0) + amountInBase;
  }

  // Day 0: Start of trip
  burnDownChartPoints.push({
    dayNumber: 0,
    dayLabel: 'Старт',
    idealRemaining: totalBudget,
    actualRemaining: totalBudget,
  });

  // Calculate real cumulative spend by day
  let runningSpend = 0;
  for (let day = 1; day <= tripDurationDays; day++) {
    const idealRemaining = Math.max(0, Math.round(totalBudget - idealStep * day));

    if (day <= daysElapsed) {
      runningSpend += spendByDay[day] || 0;
      const actualRemaining = Math.round(totalBudget - runningSpend);

      burnDownChartPoints.push({
        dayNumber: day,
        dayLabel: `День ${day}`,
        idealRemaining,
        actualRemaining,
      });
    } else {
      burnDownChartPoints.push({
        dayNumber: day,
        dayLabel: `День ${day}`,
        idealRemaining,
      });
    }
  }

  return {
    hasBudget,
    totalBudget,
    totalSpent,
    remainingBudget,
    budgetUsedPercent,
    tripDurationDays,
    daysElapsed,
    plannedDailyRate,
    actualDailyBurnRate,
    burnPaceRatio,
    burnStatus,
    burnStatusLabel,
    projectedTotalSpending,
    projectedOverUnder,
    perPersonBudget,
    perPersonSpent,
    burnDownChartPoints,
    categoryAnalysis,
  };
}
