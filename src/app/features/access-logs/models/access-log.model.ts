export type AccessEvent = 'Login' | 'Failed' | 'Blocked' | 'Logout';

export interface AccessLog {
  id: number;
  event: AccessEvent;
  /** Nulo quando o e-mail digitado não tem conta. */
  userName: string | null;
  userEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

/** Filtros nulos ou vazios não são enviados. */
export interface AccessLogQuery {
  search: string;
  event: AccessEvent | null;
  /** Início do período, incluído. */
  from: string | null;
  /** Fim do período, não incluído. */
  to: string | null;
  page: number;
  pageSize: number;
}
