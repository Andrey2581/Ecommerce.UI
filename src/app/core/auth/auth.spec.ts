import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

@Component({ template: '' })
class Page {}

function token(name: string, permission: string[] = [], role?: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ name, permission, role }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `x.${payload.replace(/=+$/, '')}.x`;
}

const settle = () => new Promise((resolve) => setTimeout(resolve));
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('Autenticação', () => {
  let auth: AuthService;
  let backend: HttpTestingController;

  beforeEach(() => {
    // O jsdom não implementa a Web Locks API.
    vi.stubGlobal('navigator', {
      ...navigator,
      locks: { request: (_: string, action: () => unknown) => action() },
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Page },
          {
            path: '',
            canActivateChild: [authGuard],
            children: [
              { path: '', pathMatch: 'full', component: Page },
              { path: 'stock', component: Page, data: { permission: 'stock.view' } },
            ],
          },
        ]),
      ],
    });
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.unstubAllGlobals();
  });

  async function login(accessToken: string): Promise<void> {
    const done = auth.login({ email: 'a@a.com', password: 'x' });
    backend.expectOne('/api/auth/login').flush({ accessToken });
    await done;
  }

  it('lê nome com acento e permissões do token', async () => {
    await login(token('João Ação', ['stock.view']));

    expect(auth.user()).toEqual({ name: 'João Ação', permissions: ['stock.view'] });
    expect(auth.hasPermission('stock.edit')).toBe(false);
  });

  it('só o perfil de administrador do token libera o que é do administrador', async () => {
    await login(token('Ana', ['stock.view']));
    expect(auth.hasPermission('admin')).toBe(false);

    await login(token('Ana', ['stock.view'], 'admin'));
    expect(auth.hasPermission('admin')).toBe(true);
    expect(auth.hasPermission('stock.view')).toBe(true);
  });

  it('renova uma única vez para requisições simultâneas e as repete com o token novo', async () => {
    await login(token('Antigo'));
    const http = TestBed.inject(HttpClient);
    const results = ['/api/a', '/api/b'].map((url) => firstValueFrom(http.get(url)));

    backend.expectOne('/api/a').flush(null, unauthorized);
    backend.expectOne('/api/b').flush(null, unauthorized);
    backend.expectOne('/api/auth/refresh').flush({ accessToken: token('Novo') });
    await settle();

    for (const url of ['/api/a', '/api/b']) {
      const retry = backend.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe(`Bearer ${token('Novo')}`);
      retry.flush('ok');
    }
    expect(await Promise.all(results)).toEqual(['ok', 'ok']);
  });

  it('volta ao login quando a sessão acabou', async () => {
    await login(token('Ana'));
    const result = firstValueFrom(TestBed.inject(HttpClient).get('/api/a')).catch((e) => e.status);

    backend.expectOne('/api/a').flush(null, unauthorized);
    backend.expectOne('/api/auth/refresh').flush(null, unauthorized);

    expect(await result).toBe(401);
    await settle();
    expect(auth.user()).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2F');
  });

  it.each([204, 500])('sai depois de trocar a senha, mesmo se o logout der %s', async (status) => {
    await login(token('Ana'));
    const done = auth.changePassword('atual', 'nova-senha');

    const change = backend.expectOne({ method: 'PUT', url: '/api/auth/password' });
    expect(change.request.body).toEqual({ currentPassword: 'atual', newPassword: 'nova-senha' });
    change.flush(null);
    await settle();
    backend.expectOne('/api/auth/logout').flush(null, { status, statusText: 'x' });
    await done;

    expect(auth.user()).toBeNull();
  });

  it('não envia o token para outros endereços', async () => {
    await login(token('Ana'));
    TestBed.inject(HttpClient).get('https://example.com/api/a').subscribe();

    const request = backend.expectOne('https://example.com/api/a').request;
    expect(request.headers.has('Authorization')).toBe(false);
  });

  it('a rota exige login e depois a permissão', async () => {
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/stock');
    expect(router.url).toBe('/login?returnUrl=%2Fstock');

    await login(token('Ana'));
    await harness.navigateByUrl('/stock');
    expect(router.url).toBe('/');

    await login(token('Ana', ['stock.view']));
    await harness.navigateByUrl('/stock');
    expect(router.url).toBe('/stock');
  });
});
