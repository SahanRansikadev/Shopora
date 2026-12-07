export const STORE_TYPES = [
  'CLOTHING',
  'ELECTRONICS',
  'HOME_LIVING',
  'BEAUTY',
  'BOOKS_STATIONERY',
  'FOOD_GROCERY',
  'SPORTS_OUTDOORS',
  'HANDMADE',
  'OTHER',
] as const;

export type StoreType = (typeof STORE_TYPES)[number];

export const STORE_TYPE_LABELS: Record<StoreType, string> = {
  CLOTHING: 'Clothing & Accessories',
  ELECTRONICS: 'Electronics',
  HOME_LIVING: 'Home & Living',
  BEAUTY: 'Beauty & Personal Care',
  BOOKS_STATIONERY: 'Books & Stationery',
  FOOD_GROCERY: 'Food & Grocery',
  SPORTS_OUTDOORS: 'Sports & Outdoors',
  HANDMADE: 'Handmade & Crafts',
  OTHER: 'Other',
};

export const STORE_TYPE_CATEGORY_SLUGS: Record<StoreType, string> = {
  CLOTHING: 'clothing-accessories',
  ELECTRONICS: 'electronics',
  HOME_LIVING: 'home-living',
  BEAUTY: 'beauty-personal-care',
  BOOKS_STATIONERY: 'books-stationery',
  FOOD_GROCERY: 'food-grocery',
  SPORTS_OUTDOORS: 'sports-outdoors',
  HANDMADE: 'handmade-crafts',
  OTHER: 'other',
};
