import { Validators } from '@angular/forms';

// Mesmos limites da Authentication.API.
export const USER_NAME_MAX_LENGTH = 150;
export const USER_EMAIL_MAX_LENGTH = 254;
export const PASSWORD_VALIDATORS = [
  Validators.required,
  Validators.pattern(/\S/),
  Validators.minLength(8),
  Validators.maxLength(128),
];

export interface User {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  roles: { id: number; name: string }[];
}

export interface UserInput {
  name: string;
  email: string;
  roleIds: number[];
}

/** Filtros nulos ou vazios não são enviados. */
export interface UserQuery {
  search: string;
  isActive: boolean | null;
  page: number;
  pageSize: number;
}
