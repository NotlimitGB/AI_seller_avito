import { describe, expect, it } from 'vitest';

import { buildDescriptionDiff } from '@/features/ads/diff';

describe('buildDescriptionDiff', () => {
  it('marks removed and added fragments in the correct columns', () => {
    const diff = buildDescriptionDiff(
      'Продаю ноутбук в хорошем состоянии',
      'Продаю ноутбук в отличном состоянии и с зарядкой',
    );

    expect(diff.before.some(segment => segment.kind === 'removed')).toBe(true);
    expect(diff.after.some(segment => segment.kind === 'added')).toBe(true);
    expect(diff.after.map(segment => segment.value).join('')).toContain(
      'и с зарядкой',
    );
  });
});

