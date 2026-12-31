// Mesmo limite da Authentication.API.
export const ROLE_NAME_MAX_LENGTH = 100;

export interface Role {
  id: number;
  name: string;
  /** Tem acesso a tudo e não pode ser alterado. */
  isAdministrator: boolean;
  /** Códigos das permissões, como `stock.view`. */
  permissions: string[];
}

export interface RoleInput {
  name: string;
  permissions: string[];
}

export interface Permission {
  code: string;
  description: string;
}
