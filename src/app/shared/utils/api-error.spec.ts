import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  const message = (status: number, error?: unknown) =>
    apiErrorMessage(new HttpErrorResponse({ status, error }));

  it('usa a mensagem da API', () => {
    expect(message(400, { errors: { Name: ['a', 'b'], Sku: ['c'] } })).toBe('a b c');
    expect(message(409, { detail: 'Já existe.' })).toBe('Já existe.');
  });

  it('tem um texto padrão quando a API não explica o erro', () => {
    for (const text of [message(0), message(500, 'Bad gateway'), apiErrorMessage(new Error('x'))]) {
      expect(text).toContain('Tente novamente');
    }
    expect(message(403)).toContain('permissão');
  });
});
