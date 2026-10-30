import { SplitAllocation, SplitType } from '../types';

/**
 * Rounds a number to exactly two decimal places (cents/kopecks).
 */
export function roundToTwoDecimals(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Converts a dollar/hryvnia amount into integer cents to avoid floating point issues.
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Converts integer cents back to decimal currency.
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Splits an amount equally among participants with penny remainder allocation.
 * E.g., $100 / 3 => 33.34, 33.33, 33.33. Total sum is guaranteed to equal exact total.
 */
export function splitEqually(totalAmount: number, participantIds: string[]): SplitAllocation[] {
  if (participantIds.length === 0) return [];
  if (totalAmount <= 0) {
    return participantIds.map((id) => ({ participantId: id, amount: 0 }));
  }

  const totalCents = toCents(totalAmount);
  const n = participantIds.length;
  const baseCents = Math.floor(totalCents / n);
  let remainderCents = totalCents % n;

  return participantIds.map((id) => {
    let cents = baseCents;
    if (remainderCents > 0) {
      cents += 1;
      remainderCents -= 1;
    }
    return {
      participantId: id,
      amount: fromCents(cents),
    };
  });
}

/**
 * Splits an amount by exact amounts specified for each participant.
 * Throws or returns validation status if sum does not match total amount.
 */
export function splitByExact(
  totalAmount: number,
  exactValues: { participantId: string; amount: number }[]
): { allocations: SplitAllocation[]; isValid: boolean; difference: number } {
  const targetCents = toCents(totalAmount);
  let sumCents = 0;

  const allocations: SplitAllocation[] = exactValues.map((item) => {
    const cents = toCents(item.amount);
    sumCents += cents;
    return {
      participantId: item.participantId,
      amount: item.amount,
      specifiedValue: item.amount,
    };
  });

  const diffCents = targetCents - sumCents;
  return {
    allocations,
    isValid: diffCents === 0,
    difference: fromCents(diffCents),
  };
}

/**
 * Splits an amount by percentages.
 * Automatically distributes penny rounding to match total cents exactly.
 */
export function splitByPercentage(
  totalAmount: number,
  percentageValues: { participantId: string; percentage: number }[]
): { allocations: SplitAllocation[]; isValid: boolean; totalPercentage: number } {
  const totalCents = toCents(totalAmount);
  const totalPercentage = percentageValues.reduce((acc, cur) => acc + cur.percentage, 0);

  // Check if percentages add up to 100 (within a small tolerance for floating point)
  const isPercentageValid = Math.abs(totalPercentage - 100) < 0.01;

  let allocatedCents = 0;
  const allocations: SplitAllocation[] = percentageValues.map((item) => {
    const rawCents = Math.floor((totalCents * item.percentage) / 100);
    allocatedCents += rawCents;
    return {
      participantId: item.participantId,
      amount: fromCents(rawCents),
      specifiedValue: item.percentage,
    };
  });

  // Distribute any remainder cents to participants with the largest percentage shares
  let remainderCents = totalCents - allocatedCents;
  if (remainderCents > 0) {
    const sortedIndices = [...percentageValues.keys()].sort(
      (a, b) => percentageValues[b].percentage - percentageValues[a].percentage
    );

    for (let i = 0; i < remainderCents; i++) {
      const idx = sortedIndices[i % sortedIndices.length];
      allocations[idx].amount = roundToTwoDecimals(allocations[idx].amount + 0.01);
    }
  }

  return {
    allocations,
    isValid: isPercentageValid,
    totalPercentage: roundToTwoDecimals(totalPercentage),
  };
}

/**
 * Splits an amount by weighted shares (e.g. 2 shares vs 1 share, or days stayed).
 */
export function splitByShares(
  totalAmount: number,
  shareValues: { participantId: string; shares: number }[]
): { allocations: SplitAllocation[]; isValid: boolean; totalShares: number } {
  const totalShares = shareValues.reduce((acc, cur) => acc + Math.max(0, cur.shares), 0);
  if (totalShares <= 0) {
    return {
      allocations: shareValues.map((s) => ({ participantId: s.participantId, amount: 0, specifiedValue: 0 })),
      isValid: false,
      totalShares: 0,
    };
  }

  const totalCents = toCents(totalAmount);
  let allocatedCents = 0;

  const allocations: SplitAllocation[] = shareValues.map((item) => {
    const effectiveShares = Math.max(0, item.shares);
    const rawCents = Math.floor((totalCents * effectiveShares) / totalShares);
    allocatedCents += rawCents;
    return {
      participantId: item.participantId,
      amount: fromCents(rawCents),
      specifiedValue: item.shares,
    };
  });

  // Distribute remaining cents
  let remainderCents = totalCents - allocatedCents;
  if (remainderCents > 0) {
    const sortedIndices = [...shareValues.keys()].sort(
      (a, b) => shareValues[b].shares - shareValues[a].shares
    );

    for (let i = 0; i < remainderCents; i++) {
      const idx = sortedIndices[i % sortedIndices.length];
      allocations[idx].amount = roundToTwoDecimals(allocations[idx].amount + 0.01);
    }
  }

  return {
    allocations,
    isValid: true,
    totalShares,
  };
}

/**
 * General split dispatcher helper.
 */
export function calculateSplits(
  splitType: SplitType,
  totalAmount: number,
  inputs: { participantId: string; value?: number }[]
): SplitAllocation[] {
  switch (splitType) {
    case 'equal':
      return splitEqually(
        totalAmount,
        inputs.map((i) => i.participantId)
      );
    case 'exact':
      return splitByExact(
        totalAmount,
        inputs.map((i) => ({ participantId: i.participantId, amount: i.value ?? 0 }))
      ).allocations;
    case 'percentage':
      return splitByPercentage(
        totalAmount,
        inputs.map((i) => ({ participantId: i.participantId, percentage: i.value ?? 0 }))
      ).allocations;
    case 'shares':
      return splitByShares(
        totalAmount,
        inputs.map((i) => ({ participantId: i.participantId, shares: i.value ?? 1 }))
      ).allocations;
  }
}

