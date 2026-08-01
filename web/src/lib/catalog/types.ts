export type CatalogProduct = {
  id: string;
  slug?: string;
  sku: string;
  name: string;
  description: string;
  priceCents: number;
  discountPriceCents?: number;
  stock: number;
  categoryId: string | null;
  isActive?: boolean;
  isFeatured?: boolean;
  primaryImageUrl?: string | null;
  model3dUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CatalogListResponse = {
  products?: CatalogProduct[];
};

export type CatalogProductImage = {
  id: string;
  productId: string;
  imageUrl: string;
  isPrimary: boolean;
};

export type CatalogDetailResponse = {
  product?: CatalogProduct | null;
  images?: CatalogProductImage[];
};
