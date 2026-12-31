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

const settle = () => new Promise((resolve) => setTimeout(resolve));
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('Autenticação', () => {
  let auth: AuthService;
  let backend: HttpTestingController;

  beforeEach(() => {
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

  afterEach(() => backend.verify());

  async function login(...permissions: string[]): Promise<void> {
    const done = auth.login({ email: 'a@a.com', password: 'x' });
    backend.expectOne('/api/auth/login').flush({ name: 'Ana', permissions });
    await done;
  }

  const get = (url: string) =>
    firstValueFrom(TestBed.inject(HttpClient).get(url)).catch((error) => error.status);

  it('conhece só as permissões que o gateway devolveu', async () => {
    await login('stock.view');

    expect(auth.user()?.name).toBe('Ana');
    expect(auth.hasPermission('stock.view')).toBe(true);
    expect(auth.hasPermission('admin')).toBe(false);
  });

  it('recupera a sessão ao abrir e entende que 401 é não estar logado', async () => {
    let done = auth.load();
    backend.expectOne('/api/auth/session').flush({ name: 'Ana', permissions: [] });
    await done;
    expect(auth.user()?.name).toBe('Ana');

    done = auth.load();
    backend.expectOne('/api/auth/session').flush(null, unauthorized);
    await done;
    expect(auth.user()).toBeNull();
  });

  it('volta uma única vez ao login quando a sessão acaba', async () => {
    await login();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const results = [get('/api/a'), get('/api/b')];

    backend.expectOne('/api/a').flush(null, unauthorized);
    backend.expectOne('/api/b').flush(null, unauthorized);

    expect(await Promise.all(results)).toEqual([401, 401]);
    await settle();
    expect(auth.user()).toBeNull();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2F');
  });

  it('atualiza as permissões quando a API recusa por falta delas', async () => {
    await login('stock.view', 'stock.edit');
    const result = get('/api/a');
    backend.expectOne('/api/a').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(await result).toBe(403);

    backend.expectOne('/api/auth/session').flush({ name: 'Ana', permissions: ['stock.view'] });
    await settle();
    expect(auth.hasPermission('stock.edit')).toBe(false);
  });

  it.each([204, 500])('sai depois de trocar a senha, mesmo se o logout der %s', async (status) => {
    await login();
    const done = auth.changePassword('atual', 'nova-senha');

    const change = backend.expectOne({ method: 'PUT', url: '/api/auth/password' });
    expect(change.request.body).toEqual({ currentPassword: 'atual', newPassword: 'nova-senha' });
    change.flush(null);
    await settle();
    backend.expectOne('/api/auth/logout').flush(null, { status, statusText: 'x' });
    await done;

    expect(auth.user()).toBeNull();
  });

  it('envia o cabeçalho anti-CSRF só para a própria API', () => {
    const http = TestBed.inject(HttpClient);
    http.post('/api/a', null).subscribe();
    http.get('https://example.com/api/a').subscribe();

    expect(backend.expectOne('/api/a').request.headers.has('X-CSRF')).toBe(true);
    expect(backend.expectOne('https://example.com/api/a').request.headers.has('X-CSRF')).toBe(
      false,
    );
  });

  it('a rota exige login e depois a permissão', async () => {
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/stock');
    expect(router.url).toBe('/login?returnUrl=%2Fstock');

    await login();
    await harness.navigateByUrl('/stock');
    expect(router.url).toBe('/');

    await login('stock.view');
    await harness.navigateByUrl('/stock');
    expect(router.url).toBe('/stock');
  });
});
