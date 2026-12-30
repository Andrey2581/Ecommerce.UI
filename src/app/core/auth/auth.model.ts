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
