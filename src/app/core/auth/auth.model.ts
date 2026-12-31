/** Perfil que a Authentication.API põe no token; aqui é conferido como as permissões. */
export const ADMINISTRATOR = 'admin';

export interface Credentials {
  email: string;
  password: string;
}

export interface AccessTokenResponse {
  accessToken: string;
  expiresAt: string;
}

export interface User {
  name: string;
  permissions: string[];
}
