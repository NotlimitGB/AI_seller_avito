export type ItemCategory = 'auto' | 'real_estate' | 'electronics';
export type AutoTransmission = 'automatic' | 'manual';
export type RealEstateType = 'flat' | 'house' | 'room';
export type ElectronicsType = 'phone' | 'laptop' | 'misc';
export type ElectronicsCondition = 'new' | 'used';

export type AutoItemParams = {
  brand?: string;
  model?: string;
  yearOfManufacture?: number;
  transmission?: AutoTransmission;
  mileage?: number;
  enginePower?: number;
};

export type RealEstateItemParams = {
  type?: RealEstateType;
  address?: string;
  area?: number;
  floor?: number;
};

export type ElectronicsItemParams = {
  type?: ElectronicsType;
  brand?: string;
  model?: string;
  condition?: ElectronicsCondition;
  color?: string;
};

type AdBase = {
  id: number;
  title: string;
  description?: string;
  price: number | null;
  createdAt: string;
  updatedAt: string;
  needsRevision: boolean;
};

export type AutoAd = AdBase & {
  category: 'auto';
  params: AutoItemParams;
};

export type RealEstateAd = AdBase & {
  category: 'real_estate';
  params: RealEstateItemParams;
};

export type ElectronicsAd = AdBase & {
  category: 'electronics';
  params: ElectronicsItemParams;
};

export type AdItem = AutoAd | RealEstateAd | ElectronicsAd;

export type ListLayout = 'grid' | 'list';
export type SortOption =
  | 'createdAt-desc'
  | 'createdAt-asc'
  | 'price-desc'
  | 'price-asc'
  | 'title-asc';

export type AdsFilters = {
  search: string;
  categories: ItemCategory[];
  needsRevisionOnly: boolean;
  sort: SortOption;
  page: number;
  pageSize: number;
  layout: ListLayout;
};

export type ItemFormValues = {
  category: ItemCategory;
  title: string;
  description: string;
  price: string;
  params: Record<string, string>;
};

export type ItemUpdateInput =
  | {
      category: 'auto';
      title: string;
      description?: string;
      price: number;
      params: AutoItemParams;
    }
  | {
      category: 'real_estate';
      title: string;
      description?: string;
      price: number;
      params: RealEstateItemParams;
    }
  | {
      category: 'electronics';
      title: string;
      description?: string;
      price: number;
      params: ElectronicsItemParams;
    };

export type PriceSuggestion = {
  value: number;
  rationale: string;
};

export type AiChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};
