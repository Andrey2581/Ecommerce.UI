import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';
import { Credentials, User } from './auth.model';

/** A sessão fica no gateway, num cookie que o JavaScript não lê: aqui só chega quem entrou e o que pode fazer. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;
  private readonly currentUser = signal<User | null>(null);

  readonly user = this.currentUser.asReadonly();

  // Só decide o que aparece na tela; quem protege os dados é a API.
  hasPermission(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  /** Busca quem está logado e as permissões atuais. */
  async load(): Promise<void> {
    try {
      this.currentUser.set(await firstValueFrom(this.http.get<User>(`${this.url}/session`)));
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) throw error;

      this.clear();
    }
  }

  async login(credentials: Credentials): Promise<void> {
    this.currentUser.set(
      await firstValueFrom(this.http.post<User>(`${this.url}/login`, credentials)),
    );
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post(`${this.url}/logout`, null));
    this.clear();
  }

  /** Troca a senha e sai: a API encerra todas as sessões do usuário, inclusive esta. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await firstValueFrom(this.http.put(`${this.url}/password`, { currentPassword, newPassword }));
    // A senha já mudou: falhar ao apagar o cookie, que não vale mais, não pode parecer um erro.
    await this.logout().catch(() => this.clear());
  }

  /** Esquece o usuário quando o gateway avisa que a sessão acabou. */
  clear(): void {
    this.currentUser.set(null);
  }
}
