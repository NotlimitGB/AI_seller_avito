import type {
  AdsFilters,
  ElectronicsCondition,
  ElectronicsType,
  ItemCategory,
  ListLayout,
  RealEstateType,
  SortOption,
  AutoTransmission,
} from '@/types/ads';

export type FieldOption = {
  value: string;
  label: string;
};

export type ParamFieldDefinition = {
  key: string;
  label: string;
  input: 'text' | 'number' | 'select';
  placeholder?: string;
  options?: FieldOption[];
};

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  auto: 'Транспорт',
  real_estate: 'Недвижимость',
  electronics: 'Электроника',
};

export const CATEGORY_OPTIONS: Array<FieldOption & { value: ItemCategory }> = [
  { value: 'electronics', label: 'Электроника' },
  { value: 'auto', label: 'Транспорт' },
  { value: 'real_estate', label: 'Недвижимость' },
];

export const SORT_OPTIONS: Array<FieldOption & { value: SortOption }> = [
  { value: 'createdAt-desc', label: 'По новизне' },
  { value: 'createdAt-asc', label: 'Сначала старые' },
  { value: 'price-desc', label: 'Цена по убыванию' },
  { value: 'price-asc', label: 'Цена по возрастанию' },
  { value: 'title-asc', label: 'По названию' },
];

export const LAYOUT_OPTIONS: Array<FieldOption & { value: ListLayout }> = [
  { value: 'grid', label: 'Сетка' },
  { value: 'list', label: 'Список' },
];

export const DEFAULT_FILTERS: AdsFilters = {
  search: '',
  categories: [],
  needsRevisionOnly: false,
  sort: 'createdAt-desc',
  page: 1,
  pageSize: 10,
  layout: 'grid',
};

const AUTO_TRANSMISSIONS: Array<FieldOption & { value: AutoTransmission }> = [
  { value: 'automatic', label: 'Автомат' },
  { value: 'manual', label: 'Механика' },
];

const REAL_ESTATE_TYPES: Array<FieldOption & { value: RealEstateType }> = [
  { value: 'flat', label: 'Квартира' },
  { value: 'house', label: 'Дом' },
  { value: 'room', label: 'Комната' },
];

const ELECTRONICS_TYPES: Array<FieldOption & { value: ElectronicsType }> = [
  { value: 'phone', label: 'Телефон' },
  { value: 'laptop', label: 'Ноутбук' },
  { value: 'misc', label: 'Другое' },
];

const ELECTRONICS_CONDITIONS: Array<
  FieldOption & { value: ElectronicsCondition }
> = [
  { value: 'new', label: 'Новое' },
  { value: 'used', label: 'Б/у' },
];

export const CATEGORY_FIELDS: Record<ItemCategory, ParamFieldDefinition[]> = {
  auto: [
    {
      key: 'brand',
      label: 'Бренд',
      input: 'text',
      placeholder: 'Например, Toyota',
    },
    {
      key: 'model',
      label: 'Модель',
      input: 'text',
      placeholder: 'Например, Camry',
    },
    {
      key: 'yearOfManufacture',
      label: 'Год выпуска',
      input: 'number',
      placeholder: '2020',
    },
    {
      key: 'transmission',
      label: 'Коробка передач',
      input: 'select',
      options: AUTO_TRANSMISSIONS,
    },
    {
      key: 'mileage',
      label: 'Пробег, км',
      input: 'number',
      placeholder: '120000',
    },
    {
      key: 'enginePower',
      label: 'Мощность, л.с.',
      input: 'number',
      placeholder: '150',
    },
  ],
  real_estate: [
    {
      key: 'type',
      label: 'Тип объекта',
      input: 'select',
      options: REAL_ESTATE_TYPES,
    },
    {
      key: 'address',
      label: 'Адрес',
      input: 'text',
      placeholder: 'Город, улица, дом',
    },
    {
      key: 'area',
      label: 'Площадь, м²',
      input: 'number',
      placeholder: '54.5',
    },
    {
      key: 'floor',
      label: 'Этаж',
      input: 'number',
      placeholder: '7',
    },
  ],
  electronics: [
    {
      key: 'type',
      label: 'Тип',
      input: 'select',
      options: ELECTRONICS_TYPES,
    },
    {
      key: 'brand',
      label: 'Бренд',
      input: 'text',
      placeholder: 'Например, Apple',
    },
    {
      key: 'model',
      label: 'Модель',
      input: 'text',
      placeholder: 'Например, MacBook Air',
    },
    {
      key: 'condition',
      label: 'Состояние',
      input: 'select',
      options: ELECTRONICS_CONDITIONS,
    },
    {
      key: 'color',
      label: 'Цвет',
      input: 'text',
      placeholder: 'Например, серебристый',
    },
  ],
};

