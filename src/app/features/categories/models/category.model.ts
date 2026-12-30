// Mesmos limites da Products.API.
export const CATEGORY_NAME_MAX_LENGTH = 100;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 500;

export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface CategoryInput {
  name: string;
  description: string | null;
}
