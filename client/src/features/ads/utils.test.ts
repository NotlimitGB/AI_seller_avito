import { describe, expect, it } from 'vitest';

import { getMissingFieldLabels, toUpdatePayload } from '@/features/ads/utils';
import type { AdItem, ItemFormValues } from '@/types/ads';

describe('getMissingFieldLabels', () => {
  it('returns description and category field labels when data is incomplete', () => {
    const item: AdItem = {
      id: 6,
      category: 'electronics',
      title: 'MP3 player',
      description: '',
      price: 1200,
      createdAt: '2026-03-06T00:00:00.000Z',
      updatedAt: '2026-03-06T00:00:00.000Z',
      needsRevision: true,
      params: {},
    };

    expect(getMissingFieldLabels(item)).toEqual([
      'Описание',
      'Тип',
      'Бренд',
      'Модель',
      'Состояние',
      'Цвет',
    ]);
  });
});

describe('toUpdatePayload', () => {
  it('converts string-based form values into a typed payload', () => {
    const formValues: ItemFormValues = {
      category: 'auto',
      title: ' Toyota Camry ',
      description: ' Свежее обслуживание ',
      price: '1850000',
      params: {
        brand: 'Toyota',
        model: 'Camry',
        yearOfManufacture: '2020',
        transmission: 'automatic',
        mileage: '55000',
        enginePower: '181',
      },
    };

    expect(toUpdatePayload(formValues)).toEqual({
      category: 'auto',
      title: 'Toyota Camry',
      description: 'Свежее обслуживание',
      price: 1850000,
      params: {
        brand: 'Toyota',
        model: 'Camry',
        yearOfManufacture: 2020,
        transmission: 'automatic',
        mileage: 55000,
        enginePower: 181,
      },
    });
  });
});
