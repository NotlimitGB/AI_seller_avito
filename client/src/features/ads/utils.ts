import { CATEGORY_FIELDS, CATEGORY_LABELS } from '@/features/ads/constants';
import type {
  AdItem,
  AdsFilters,
  AutoItemParams,
  ElectronicsItemParams,
  ItemCategory,
  ItemFormValues,
  ItemUpdateInput,
  RealEstateItemParams,
  SortOption,
} from '@/types/ads';

export function formatPrice(value: number | null) {
  if (value === null) {
    return 'Цена не указана';
  }

  return `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export function getCategoryLabel(category: ItemCategory) {
  return CATEGORY_LABELS[category];
}

export function getFieldLabel(category: ItemCategory, key: string) {
  return (
    CATEGORY_FIELDS[category].find(field => field.key === key)?.label ?? key
  );
}

export function getReadableParamValue(
  category: ItemCategory,
  key: string,
  value: string | number,
) {
  const field = CATEGORY_FIELDS[category].find(candidate => candidate.key === key);

  if (!field?.options) {
    return String(value);
  }

  return field.options.find(option => option.value === String(value))?.label ?? String(value);
}

function isFilled(value: unknown) {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  return true;
}

export function getMissingFieldLabels(item: Pick<AdItem, 'category' | 'description' | 'params'>) {
  const missing: string[] = [];

  if (!isFilled(item.description)) {
    missing.push('Описание');
  }

  for (const field of CATEGORY_FIELDS[item.category]) {
    if (!isFilled(item.params[field.key as keyof typeof item.params])) {
      missing.push(field.label);
    }
  }

  return missing;
}

export function getVisibleCharacteristics(item: AdItem) {
  return CATEGORY_FIELDS[item.category]
    .map(field => {
      const rawValue = item.params[field.key as keyof typeof item.params];

      if (!isFilled(rawValue)) {
        return null;
      }

      return {
        key: field.key,
        label: field.label,
        value: getReadableParamValue(
          item.category,
          field.key,
          rawValue as string | number,
        ),
      };
    })
    .filter(Boolean) as Array<{ key: string; label: string; value: string }>;
}

export function toFormValues(item: AdItem): ItemFormValues {
  const params = Object.fromEntries(
    CATEGORY_FIELDS[item.category].map(field => [
      field.key,
      item.params[field.key as keyof typeof item.params] !== undefined
        ? String(item.params[field.key as keyof typeof item.params])
        : '',
    ]),
  );

  return {
    category: item.category,
    title: item.title,
    description: item.description ?? '',
    price: item.price !== null ? String(item.price) : '',
    params,
  };
}

function toNumberOrUndefined(value: string) {
  if (!value.trim()) {
    return undefined;
  }

  const parsedNumber = Number(value);
  return Number.isFinite(parsedNumber) ? parsedNumber : undefined;
}

function normalizeDescription(value: string) {
  return value.trim();
}

export function toUpdatePayload(formValues: ItemFormValues): ItemUpdateInput {
  const basePayload = {
    category: formValues.category,
    title: formValues.title.trim(),
    description: normalizeDescription(formValues.description),
    price: Number(formValues.price),
  };

  if (formValues.category === 'auto') {
    const params: AutoItemParams = {
      brand: formValues.params.brand?.trim() || undefined,
      model: formValues.params.model?.trim() || undefined,
      yearOfManufacture: toNumberOrUndefined(formValues.params.yearOfManufacture ?? ''),
      transmission:
        (formValues.params.transmission as AutoItemParams['transmission']) || undefined,
      mileage: toNumberOrUndefined(formValues.params.mileage ?? ''),
      enginePower: toNumberOrUndefined(formValues.params.enginePower ?? ''),
    };

    return { ...basePayload, category: 'auto', params };
  }

  if (formValues.category === 'real_estate') {
    const params: RealEstateItemParams = {
      type: (formValues.params.type as RealEstateItemParams['type']) || undefined,
      address: formValues.params.address?.trim() || undefined,
      area: toNumberOrUndefined(formValues.params.area ?? ''),
      floor: toNumberOrUndefined(formValues.params.floor ?? ''),
    };

    return { ...basePayload, category: 'real_estate', params };
  }

  const params: ElectronicsItemParams = {
    type: (formValues.params.type as ElectronicsItemParams['type']) || undefined,
    brand: formValues.params.brand?.trim() || undefined,
    model: formValues.params.model?.trim() || undefined,
    condition:
      (formValues.params.condition as ElectronicsItemParams['condition']) ||
      undefined,
    color: formValues.params.color?.trim() || undefined,
  };

  return { ...basePayload, category: 'electronics', params };
}

function getSortValue(item: AdItem, sort: SortOption) {
  switch (sort) {
    case 'createdAt-asc':
    case 'createdAt-desc':
      return new Date(item.createdAt).valueOf();
    case 'price-asc':
    case 'price-desc':
      return item.price ?? 0;
    case 'title-asc':
      return item.title.toLowerCase();
  }
}

export function applyFilters(items: AdItem[], filters: AdsFilters) {
  const searchValue = filters.search.trim().toLowerCase();

  return items
    .filter(item => {
      if (searchValue && !item.title.toLowerCase().includes(searchValue)) {
        return false;
      }

      if (
        filters.categories.length > 0 &&
        !filters.categories.includes(item.category)
      ) {
        return false;
      }

      if (filters.needsRevisionOnly && !item.needsRevision) {
        return false;
      }

      return true;
    })
    .sort((left, right) => {
      if (filters.sort === 'title-asc') {
        return String(getSortValue(left, filters.sort)).localeCompare(
          String(getSortValue(right, filters.sort)),
          'ru',
        );
      }

      const direction = filters.sort.endsWith('-desc') ? -1 : 1;
      return (
        (Number(getSortValue(left, filters.sort)) -
          Number(getSortValue(right, filters.sort))) *
        direction
      );
    });
}

export function paginateItems(items: AdItem[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function buildAiSnapshot(formValues: ItemFormValues) {
  const lines = [
    `Категория: ${getCategoryLabel(formValues.category)}`,
    `Название: ${formValues.title.trim() || 'не указано'}`,
    `Цена: ${formValues.price.trim() || 'не указана'}`,
    `Описание: ${formValues.description.trim() || 'не указано'}`,
    'Характеристики:',
  ];

  const details = CATEGORY_FIELDS[formValues.category]
    .map(field => {
      const rawValue = formValues.params[field.key];
      if (!rawValue?.trim()) {
        return null;
      }

      return `- ${field.label}: ${getReadableParamValue(
        formValues.category,
        field.key,
        rawValue,
      )}`;
    })
    .filter((value): value is string => Boolean(value));

  if (details.length === 0) {
    lines.push('- нет данных');
  } else {
    lines.push(...details);
  }

  return lines.join('\n');
}

export function getDraftStorageKey(adId: number) {
  return `avito-ad-draft:${adId}`;
}

export function createEmptyParams(category: ItemCategory) {
  return Object.fromEntries(
    CATEGORY_FIELDS[category].map(field => [field.key, '']),
  );
}
