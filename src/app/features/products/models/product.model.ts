// Mesmos limites da Products.API.
export const PRODUCT_NAME_MAX_LENGTH = 150;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 2000;
export const PRODUCT_SKU_MAX_LENGTH = 50;

export interface Product {
  id: number;
  name: string;
  description: string | null;
  sku: string;
  price: number;
  categoryId: number;
  categoryName: string;
  isActive: boolean;
  stockQuantity: number;
  minimumStock: number;
}

export interface ProductInput {
  name: string;
  description: string | null;
  sku: string;
  price: number;
  categoryId: number;
}

/** Filtros nulos ou vazios não são enviados. */
export interface ProductQuery {
  search: string;
  categoryId: number | null;
  isActive: boolean | null;
  lowStock: boolean | null;
  page: number;
  pageSize: number;
}
