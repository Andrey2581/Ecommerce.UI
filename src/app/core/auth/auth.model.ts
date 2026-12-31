/** Perfil de administrador; o gateway o devolve junto com as permissões. */
export const ADMINISTRATOR = 'admin';

export interface Credentials {
  email: string;
  password: string;
}

export interface User {
  name: string;
  permissions: string[];
}
