export type MaisonId = 'casavillaro' | 'pantsbands';

export type CategoryId =
  | 'all'
  | 'outerwear'
  | 'tops'
  | 'bottoms'
  | 'shoes'
  | 'accessories';

export type SortMode = 'newest' | 'price_asc' | 'price_desc';

export type ActiveTab = 'catalog' | 'favorites' | 'cart' | 'info';

export interface ProductCondition {
  score: string;
  note: string;
  isMint: boolean;
}

export interface ModelInfo {
  height?: string;
  weight?: string;
  size?: string;
}

export interface MeasurementRow {
  label: string;
  value: string;
}

export interface ProductItem {
  id: string;
  postId: number;
  sourceChannel: string;
  maison: MaisonId;
  title: string;
  brand: string;
  category: Exclude<CategoryId, 'all'>;
  price: number;
  size: string;
  sizeGroup: string;
  condition: ProductCondition;
  modelInfo: ModelInfo | null;
  measurements: MeasurementRow[];
  thumb: string;
  photos: string[];
  telegramUrl: string;
  date: string;
}

export interface CatalogPayload {
  updatedAt: string;
  counts: {
    total: number;
    casavillaro: number;
    pantsbands: number;
  };
  items: ProductItem[];
}

export interface ReviewItem {
  id: string;
  text: string;
  date: string;
  photo: string | null;
  telegramUrl: string;
}

export interface ReviewsPayload {
  updatedAt: string;
  reviews: ReviewItem[];
}

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  all: 'Всё наличие',
  outerwear: 'Пуховики и куртки',
  tops: 'Худи и кофты',
  bottoms: 'Штаны и джинсы',
  shoes: 'Обувь',
  accessories: 'Шарфы и шапки',
};

export const STORE_CONTACTS = {
  managerHandle: 'kishzaika',
  managerUrl: 'https://t.me/kishzaika',
  casaChannel: 'https://t.me/casavillaro',
  pantsChannel: 'https://t.me/pantsbands',
  stockChannel: 'https://t.me/pantsbandsavailability',
  reviewsChannel: 'https://t.me/pantsbandsreviews',
  supplierChannel: 'https://t.me/stuffnett',
};
