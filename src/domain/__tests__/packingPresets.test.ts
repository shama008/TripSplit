import { describe, it, expect } from 'vitest';
import { getMissingPresetItems } from '../packingPresets';

describe('packingPresets', () => {
  it('filters out duplicate items already present case-insensitively', () => {
    const existing = [
      {
        id: 'pk-1',
        tripId: 't1',
        title: '  термос та пляшка для води  ',
        category: 'gear' as const,
        isGroupItem: false,
        isPacked: false,
      },
    ];

    const missing = getMissingPresetItems(existing, 'mountains', 'p1');
    expect(missing.length).toBeGreaterThan(4);
    expect(
      missing.some((i) => i.title.toLowerCase().includes('термос'))
    ).toBe(false);
    const groupItem = missing.find((i) => i.isGroupItem);
    expect(groupItem?.assignedToParticipantId).toBe('p1');
  });

  it('returns empty array for unknown preset id', () => {
    expect(getMissingPresetItems([], 'nonexistent', 'p1')).toEqual([]);
  });
});
