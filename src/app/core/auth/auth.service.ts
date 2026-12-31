import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';
import { AccessTokenResponse, Credentials, User } from './auth.model';

const SESSION_LOCK = 'session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  // Só em memória: no localStorage, um XSS conseguiria roubar o token.
  private readonly accessToken = signal<string | null>(null);
  private refreshing?: Promise<boolean>;

  readonly token = this.accessToken.asReadonly();
  readonly user = computed(() => {
    const token = this.accessToken();
    return token ? readUser(token) : null;
  });

  // Só decide o que aparece na tela; quem protege os dados é a API.
  hasPermission(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  async login(credentials: Credentials): Promise<void> {
    const session = await firstValueFrom(
      this.http.post<AccessTokenResponse>(`${this.url}/login`, credentials),
    );
    this.accessToken.set(session.accessToken);
  }

  /** Renova o token pelo cookie. Falso significa que a sessão acabou. */
  refresh(): Promise<boolean> {
    return (this.refreshing ??= this.renew().finally(() => (this.refreshing = undefined)));
  }

  async logout(): Promise<void> {
    await navigator.locks.request(SESSION_LOCK, () =>
      firstValueFrom(this.http.post(`${this.url}/logout`, null)),
    );
    this.accessToken.set(null);
  }

  /** Troca a senha e sai: a API encerra todas as sessões do usuário, inclusive esta. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await firstValueFrom(this.http.put(`${this.url}/password`, { currentPassword, newPassword }));
    // A senha já mudou: falhar ao apagar o cookie, que não vale mais, não pode parecer um erro.
    await this.logout().catch(() => this.accessToken.set(null));
  }

  private async renew(): Promise<boolean> {
    try {
      // Cada renovação troca o cookie: o lock faz as abas renovarem uma de cada vez.
      const session = await navigator.locks.request(SESSION_LOCK, () =>
        firstValueFrom(this.http.post<AccessTokenResponse>(`${this.url}/refresh`, null)),
      );
      this.accessToken.set(session.accessToken);
      return true;
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) throw error;

      this.accessToken.set(null);
      return false;
    }
  }
}

function readUser(token: string): User {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  // O atob devolve bytes; o TextDecoder preserva os acentos do nome.
  const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
  const claims = JSON.parse(new TextDecoder().decode(bytes));

  return { name: claims.name, permissions: [claims.permission ?? [], claims.role ?? []].flat() };
}
