import { Trip, KITTY_PAYER_ID, Expense } from '../types';
import { roundToTwoDecimals } from './splitEngine';

export interface KittySummary {
  isEnabled: boolean;
  totalCollected: number;
  totalSpent: number;
  balance: number;
  refundPerPerson: number;
  deficitPerPerson: number;
  spentPercentage: number;
  remainingPercentage: number;
  totalContributors: number;
  transactionsCount: number;
  status: 'healthy' | 'low' | 'empty' | 'deficit';
}

/**
 * Calculates complete analytics and refund breakdowns for the Shared Group Kitty.
 */
export function calculateKittySummary(trip: Trip): KittySummary {
  const kitty = trip.groupKitty;
  const isEnabled = Boolean(kitty?.isEnabled);
  const totalContributors = trip.participants.length;

  if (!isEnabled || !kitty || totalContributors === 0) {
    return {
      isEnabled: false,
      totalCollected: 0,
      totalSpent: 0,
      balance: 0,
      refundPerPerson: 0,
      deficitPerPerson: 0,
      spentPercentage: 0,
      remainingPercentage: 0,
      totalContributors,
      transactionsCount: 0,
      status: 'empty',
    };
  }

  // 1. Total money collected into the kitty pool across all contributions
  const totalCollected = kitty.contributions.reduce((sum, c) => {
    return sum + c.amountPerPerson * totalContributors;
  }, 0);

  // 2. Total money spent from the kitty
  const kittyExpenses = trip.expenses.filter((e) => e.paidById === KITTY_PAYER_ID);
  const totalSpent = kittyExpenses.reduce((sum, e) => {
    const rate = e.exchangeRateToBase > 0 ? e.exchangeRateToBase : 1;
    return sum + e.amount * rate;
  }, 0);

  // 3. Balance and remaining
  const balance = totalCollected - totalSpent;
  const refundPerPerson = balance > 0 ? balance / totalContributors : 0;
  const deficitPerPerson = balance < 0 ? Math.abs(balance) / totalContributors : 0;

  const spentPercentage = totalCollected > 0 ? Math.min(100, Math.round((totalSpent / totalCollected) * 100)) : 0;
  const remainingPercentage = Math.max(0, 100 - spentPercentage);

  // 4. Status determination
  let status: KittySummary['status'] = 'healthy';
  if (balance < 0) {
    status = 'deficit';
  } else if (balance === 0) {
    status = 'empty';
  } else if (remainingPercentage < 20) {
    status = 'low';
  }

  return {
    isEnabled: true,
    totalCollected: roundToTwoDecimals(totalCollected),
    totalSpent: roundToTwoDecimals(totalSpent),
    balance: roundToTwoDecimals(balance),
    refundPerPerson: roundToTwoDecimals(refundPerPerson),
    deficitPerPerson: roundToTwoDecimals(deficitPerPerson),
    spentPercentage,
    remainingPercentage,
    totalContributors,
    transactionsCount: kittyExpenses.length,
    status,
  };
}

/**
 * Filter helper to get all expenses paid from the kitty
 */
export function getKittyExpenses(expenses: Expense[]): Expense[] {
  return expenses.filter((e) => e.paidById === KITTY_PAYER_ID);
}

