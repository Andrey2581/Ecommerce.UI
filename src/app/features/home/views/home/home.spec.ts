import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Home } from './home';

registerLocaleData(localePt);

const ACTIVE = '/api/products?isActive=true&pageSize=1';
const LOW_STOCK = '/api/products?isActive=true&lowStock=true&pageSize=1';
const MOVEMENTS = '/api/products/stock/movements/recent';

describe('Painel inicial', () => {
  let backend: HttpTestingController;
  let permissions: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        {
          provide: AuthService,
          useValue: {
            user: signal({ name: 'Ana' }),
            hasPermission: (permission: string) => permissions.includes(permission),
          },
        },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  // Garante também que nada foi pedido além do que a permissão deixa ver.
  afterEach(() => backend.verify());

  const page = (fixture: ComponentFixture<Home>) => fixture.nativeElement as HTMLElement;

  it('mostra os números, que levam à lista já filtrada, e as movimentações', async () => {
    permissions = ['products.view', 'categories.view', 'stock.view'];
    const fixture = TestBed.createComponent(Home);
    backend.expectOne(ACTIVE).flush({ items: [], totalCount: 1234 });
    backend.expectOne(LOW_STOCK).flush({ items: [], totalCount: 2 });
    backend.expectOne('/api/categories').flush([{ isActive: true }, { isActive: false }]);
    backend.expectOne(MOVEMENTS).flush([
      {
        id: 2,
        productId: 5,
        productName: 'Suco',
        change: 10,
        userName: 'Ana',
        createdAt: '2027-01-01T12:00:00Z',
      },
      {
        id: 1,
        productId: 5,
        productName: 'Suco',
        change: -3,
        userName: null,
        createdAt: '2026-12-31T12:00:00Z',
      },
    ]);
    await fixture.whenStable();

    const tiles = [...page(fixture).querySelectorAll('.tile')];
    expect(tiles.map((tile) => tile.querySelector('strong')!.textContent)).toEqual([
      '1.234',
      '2',
      '1',
    ]);
    expect(tiles[1].getAttribute('href')).toBe('/products?isActive=true&lowStock=true');
    expect(tiles[1].classList).toContain('alert');
    const column = (name: string) =>
      [...page(fixture).querySelectorAll(`td.mat-column-${name}`)].map((c) =>
        c.textContent!.trim(),
      );
    expect(column('change')).toEqual(['+10', '-3']);
    expect(column('user')).toEqual(['Ana', '—']);
  });

  it('só pede e mostra o que a permissão deixa ver', async () => {
    permissions = ['stock.view'];
    const fixture = TestBed.createComponent(Home);
    backend.expectOne(MOVEMENTS).flush([{ id: 1, productId: 5, productName: 'Suco', change: 1 }]);
    await fixture.whenStable();

    expect(page(fixture).querySelector('.tile')).toBeNull();
    // A tela de estoque também exige ver produtos: sem isso, o nome não é um link.
    expect(page(fixture).querySelector('td a')).toBeNull();
    expect(page(fixture).textContent).toContain('Suco');
  });

  it('avisa quem ainda não tem permissões', async () => {
    permissions = [];
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();

    expect(page(fixture).textContent).toContain('ainda não tem permissões');
  });

  it('mostra o erro e permite tentar de novo', async () => {
    permissions = ['categories.view'];
    const fixture = TestBed.createComponent(Home);
    backend.expectOne('/api/categories').flush(null, { status: 500, statusText: 'Erro' });
    await fixture.whenStable();
    expect(page(fixture).querySelector('[role=alert]')).not.toBeNull();

    page(fixture).querySelector('button')!.click();
    backend.expectOne('/api/categories').flush([{ isActive: true }]);
    await fixture.whenStable();
    expect(page(fixture).querySelector('[role=alert]')).toBeNull();
    expect(page(fixture).querySelector('.tile strong')!.textContent).toBe('1');
  });
});
