import { Expense, SettlementPayment, ParticipantSummary, KITTY_PAYER_ID } from '../types';
import { roundToTwoDecimals } from './splitEngine';

/**
 * Calculates net balances and total spendings for all participants in a trip.
 * All calculations are converted and standardized into the trip's base currency.
 */
export function calculateBalances(
  participantIds: string[],
  expenses: Expense[],
  settlements: SettlementPayment[] = []
): Record<string, ParticipantSummary> {
  const summaries: Record<string, ParticipantSummary> = {};

  // Initialize summary for every participant
  for (const id of participantIds) {
    summaries[id] = {
      participantId: id,
      totalPaid: 0,
      totalOwed: 0,
      netBalance: 0,
    };
  }

  // 1. Process all expenses
  for (const exp of expenses) {
    // If expense was paid from shared group kitty, it does not credit an individual payer
    if (exp.paidById === KITTY_PAYER_ID) {
      continue;
    }

    const rate = exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1;
    const totalAmountInBase = exp.amount * rate;

    // Credit payer
    if (summaries[exp.paidById]) {
      summaries[exp.paidById].totalPaid += totalAmountInBase;
    }

    // Debit split participants
    for (const split of exp.splits) {
      if (summaries[split.participantId]) {
        const splitAmountInBase = split.amount * rate;
        summaries[split.participantId].totalOwed += splitAmountInBase;
      }
    }
  }

  // 2. Process all direct settlements / debt repayments
  for (const settlement of settlements) {
    // fromParticipant paid the debt
    if (summaries[settlement.fromParticipantId]) {
      summaries[settlement.fromParticipantId].totalPaid += settlement.amount;
    }
    // toParticipant received the repayment
    if (summaries[settlement.toParticipantId]) {
      summaries[settlement.toParticipantId].totalOwed += settlement.amount;
    }
  }

  // 3. Round all figures to 2 decimals and compute netBalance
  for (const id of participantIds) {
    const s = summaries[id];
    s.totalPaid = roundToTwoDecimals(s.totalPaid);
    s.totalOwed = roundToTwoDecimals(s.totalOwed);
    s.netBalance = roundToTwoDecimals(s.totalPaid - s.totalOwed);
  }

  return summaries;
}

/**
 * Returns total trip expenditure converted into base currency.
 */
export function calculateTotalTripSpending(expenses: Expense[]): number {
  const total = expenses.reduce((sum, exp) => {
    const rate = exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1;
    return sum + exp.amount * rate;
  }, 0);
  return roundToTwoDecimals(total);
}

