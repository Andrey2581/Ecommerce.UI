import { HttpErrorResponse } from '@angular/common/http';

const UNEXPECTED = 'Não foi possível concluir. Tente novamente em instantes.';
const FORBIDDEN = 'Você não tem permissão para fazer isso.';

/** Extrai a mensagem do ProblemDetails que as APIs devolvem. */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return UNEXPECTED;
  if (error.status === 403) return FORBIDDEN;

  const fieldErrors = Object.values<string[]>(error.error?.errors ?? {}).flat();
  return fieldErrors.join(' ') || error.error?.detail || UNEXPECTED;
}
