import { Trip, SimplifiedDebt } from '../types';
import { roundToTwoDecimals, toCents, fromCents } from './splitEngine';

export interface LedgerEntry {
  id: string;
  date: string;
  title: string;
  kind: 'expense' | 'settlement';
  paidInBase: number;   // positive contribution by this participant
  shareInBase: number;  // cost share / settlement receipt debited to participant
  netDelta: number;     // paidInBase - shareInBase
  currency: string;
  originalAmount: number;
  note?: string;
}

export interface ParticipantLedgerBreakdown {
  participantId: string;
  totalPaid: number;
  totalOwed: number;
  netBalance: number;
  entries: LedgerEntry[];
}

export function buildParticipantLedger(
  trip: Trip,
  participantId: string
): ParticipantLedgerBreakdown {
  const entries: LedgerEntry[] = [];
  let totalPaid = 0;
  let totalOwed = 0;

  for (const exp of trip.expenses) {
    if (exp.paidById === 'kitty') continue;

    const rate = exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1;
    const isPayer = exp.paidById === participantId;
    const split = exp.splits.find((s) => s.participantId === participantId);

    if (!isPayer && !split) continue;

    const paidInBase = isPayer ? roundToTwoDecimals(exp.amount * rate) : 0;
    const shareInBase = split ? roundToTwoDecimals(split.amount * rate) : 0;
    const netDelta = roundToTwoDecimals(paidInBase - shareInBase);

    totalPaid += paidInBase;
    totalOwed += shareInBase;

    entries.push({
      id: exp.id,
      date: exp.date,
      title: exp.title,
      kind: 'expense',
      paidInBase,
      shareInBase,
      netDelta,
      currency: exp.currency,
      originalAmount: exp.amount,
      note: exp.notes,
    });
  }

  for (const s of trip.settlements) {
    if (s.fromParticipantId === participantId) {
      totalPaid += s.amount;
      entries.push({
        id: s.id,
        date: s.date,
        title: 'Погашення боргу (ви переказали)',
        kind: 'settlement',
        paidInBase: roundToTwoDecimals(s.amount),
        shareInBase: 0,
        netDelta: roundToTwoDecimals(s.amount),
        currency: s.currency,
        originalAmount: s.amount,
        note: s.notes,
      });
    } else if (s.toParticipantId === participantId) {
      totalOwed += s.amount;
      entries.push({
        id: s.id,
        date: s.date,
        title: 'Отримане погашення боргу',
        kind: 'settlement',
        paidInBase: 0,
        shareInBase: roundToTwoDecimals(s.amount),
        netDelta: roundToTwoDecimals(-s.amount),
        currency: s.currency,
        originalAmount: s.amount,
        note: s.notes,
      });
    }
  }

  entries.sort((a, b) => b.date.localeCompare(a.date));

  const roundedPaid = roundToTwoDecimals(totalPaid);
  const roundedOwed = roundToTwoDecimals(totalOwed);

  return {
    participantId,
    totalPaid: roundedPaid,
    totalOwed: roundedOwed,
    netBalance: roundToTwoDecimals(roundedPaid - roundedOwed),
    entries,
  };
}

/**
 * Computes direct pairwise debts BEFORE Min-Cash-Flow graph simplification,
 * netting only opposite pairs (A <-> B) so users see how many transfers optimization saves.
 */
export function computePairwiseRawDebts(trip: Trip): SimplifiedDebt[] {
  const validIds = new Set(trip.participants.map((p) => p.id));
  const pairCents: Record<string, number> = {};

  const addPair = (fromId: string, toId: string, cents: number) => {
    if (fromId === toId || cents <= 0 || !validIds.has(fromId) || !validIds.has(toId)) return;
    const key = `${fromId}__${toId}`;
    pairCents[key] = (pairCents[key] || 0) + cents;
  };

  for (const exp of trip.expenses) {
    if (exp.paidById === 'kitty' || !validIds.has(exp.paidById)) continue;
    const rate = exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1;
    for (const split of exp.splits) {
      if (split.participantId === exp.paidById) continue;
      addPair(split.participantId, exp.paidById, toCents(split.amount * rate));
    }
  }

  for (const s of trip.settlements) {
    if (!validIds.has(s.fromParticipantId) || !validIds.has(s.toParticipantId)) continue;
    // Settlement from A to B reduces A's direct obligation to B (modeled as reverse credit)
    addPair(s.toParticipantId, s.fromParticipantId, toCents(s.amount));
  }

  const results: SimplifiedDebt[] = [];
  const ids = trip.participants.map((p) => p.id);

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const ab = pairCents[`${a}__${b}`] || 0;
      const ba = pairCents[`${b}__${a}`] || 0;
      const diff = ab - ba;
      if (diff > 0) {
        results.push({
          fromParticipantId: a,
          toParticipantId: b,
          amount: roundToTwoDecimals(fromCents(diff)),
        });
      } else if (diff < 0) {
        results.push({
          fromParticipantId: b,
          toParticipantId: a,
          amount: roundToTwoDecimals(fromCents(Math.abs(diff))),
        });
      }
    }
  }

  return results.sort((x, y) => y.amount - x.amount);
}
