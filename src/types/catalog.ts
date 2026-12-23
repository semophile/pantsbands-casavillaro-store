export type HouseId = 'pantsbands' | 'casavillaro';

export type CategoryId =
  | 'pants'
  | 'hoodies'
  | 'track'
  | 'outerwear'
  | 'knit'
  | 'tees'
  | 'sets'
  | 'shoes'
  | 'accessories'
  | 'puffers'
  | 'jackets'
  | 'vests'
  | 'scarves'
  | 'hats';

export type SortMode = 'newest' | 'price_asc' | 'price_desc';

export type TabId = HouseId | 'favorites' | 'cart' | 'about';

export interface ProductItem {
  id: string;
  maison: HouseId;
  /** Title exactly as in the channel, used in the message to the manager. */
  title: string;
  brand: string;
  /** Garment in Russian: «Худи», «Пуховик». */
  kind: string;
  detail: string;
  tags: string[];
  category: CategoryId;
  price: number;
  size: string;
  /** Sizes the item answers to in the size filter; empty for scarves, hats, etc. */
  sizes: string[];
  condition: { score: string; note: string; isMint: boolean };
  modelInfo: { height?: string; weight?: string; size?: string } | null;
  measurements: { label: string; value: string; group?: string }[];
  card: string;
  /** The card picture is a clean cut-out on the tile colour. */
  cut: boolean;
  photos: string[];
  telegramUrl: string;
  date: string;
}

export interface CatalogPayload {
  updatedAt: string;
  counts: { total: number; pantsbands: number; casavillaro: number };
  items: ProductItem[];
}

export interface ReviewItem {
  id: string;
  text: string;
  date: string;
  photo: string | null;
  telegramUrl: string;
}
