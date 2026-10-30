import { ParticipantSummary, SimplifiedDebt } from '../types';
import { roundToTwoDecimals, toCents, fromCents } from './splitEngine';

/**
 * Greedy Min-Cash-Flow Algorithm (Debt Simplification).
 * 
 * Given net balances of all participants, this algorithm computes the minimum number
 * of cash transfers required to settle all debts across the group.
 * 
 * Complexity:
 * - Direct debts can require up to N*(N-1)/2 transactions.
 * - This algorithm settles all debts in at most N - 1 transactions.
 * 
 * Works purely in integer cents to eliminate floating-point rounding drifts.
 */
export function simplifyDebts(summaries: Record<string, ParticipantSummary>): SimplifiedDebt[] {
  // Separate into debtors (net balance < 0) and creditors (net balance > 0)
  interface BalanceNode {
    participantId: string;
    cents: number;
  }

  const debtors: BalanceNode[] = [];
  const creditors: BalanceNode[] = [];

  for (const s of Object.values(summaries)) {
    const cents = toCents(s.netBalance);
    if (cents < 0) {
      debtors.push({ participantId: s.participantId, cents: Math.abs(cents) });
    } else if (cents > 0) {
      creditors.push({ participantId: s.participantId, cents });
    }
  }

  const transactions: SimplifiedDebt[] = [];

  // Greedy match: largest debtor pays largest creditor
  while (debtors.length > 0 && creditors.length > 0) {
    // Sort descending by magnitude
    debtors.sort((a, b) => b.cents - a.cents);
    creditors.sort((a, b) => b.cents - a.cents);

    const maxDebtor = debtors[0];
    const maxCreditor = creditors[0];

    // Determine amount to settle
    const settleCents = Math.min(maxDebtor.cents, maxCreditor.cents);

    if (settleCents > 0) {
      transactions.push({
        fromParticipantId: maxDebtor.participantId,
        toParticipantId: maxCreditor.participantId,
        amount: roundToTwoDecimals(fromCents(settleCents)),
      });
    }

    maxDebtor.cents -= settleCents;
    maxCreditor.cents -= settleCents;

    // Remove if fully settled
    if (maxDebtor.cents === 0) {
      debtors.shift();
    }
    if (maxCreditor.cents === 0) {
      creditors.shift();
    }
  }

  return transactions;
}

