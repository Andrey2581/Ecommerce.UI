import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Product } from '../../models/product.model';
import { MinimumStockForm } from '../minimum-stock-form/minimum-stock-form';
import { ProductList } from '../product-list/product-list';
import { StockMovementForm } from '../stock-movement-form/stock-movement-form';
import { Stock } from './stock';

registerLocaleData(localePt);

const product = {
  id: 5,
  name: 'Suco',
  sku: 'S1',
  stockQuantity: 2,
  minimumStock: 3,
} as Product;
const movement = { type: 'Exit', change: -1, balance: 2, createdAt: '2026-12-31T12:00:00+00:00' };

describe('Estoque', () => {
  let backend: HttpTestingController;
  let permissions: string[];
  const close = vi.fn();

  beforeEach(() => {
    close.mockClear();
    permissions = ['products.view', 'stock.view'];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { params: { id: '5' }, queryParamMap: convertToParamMap({}) } },
        },
        {
          provide: AuthService,
          useValue: { hasPermission: (permission: string) => permissions.includes(permission) },
        },
        { provide: MAT_DIALOG_DATA, useValue: product },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function open(items: object[]) {
    const fixture = TestBed.createComponent(Stock);
    backend.expectOne('/api/products/5').flush(product);
    backend
      .expectOne('/api/products/5/stock/movements?page=1&pageSize=20')
      .flush({ items, totalCount: items.length });
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra saldo, alerta e quem movimentou', async () => {
    const page = await open([
      { ...movement, id: 3, userId: 1, userName: 'José' },
      { ...movement, id: 2, userId: 7, userName: null },
      { ...movement, id: 1, userId: null, userName: null },
    ]);

    const users = [...page.querySelectorAll('td.mat-column-user')].map((c) =>
      c.textContent!.trim(),
    );
    expect(users).toEqual(['José', 'Usuário 7', '—']);
    expect(page.querySelector('.low-stock')).not.toBeNull();
    expect(page.textContent).toContain('Saída');
  });

  it('só oferece as ações a quem pode editar o estoque', async () => {
    expect((await open([])).querySelector('.buttons')).toBeNull();
    permissions.push('stock.edit');
    expect((await open([])).querySelector('.buttons')).not.toBeNull();
  });

  it('a lista leva ao estoque sem oferecer a edição do produto', async () => {
    const fixture = TestBed.createComponent(ProductList);
    backend
      .expectOne('/api/products?page=1&pageSize=20')
      .flush({ items: [product], totalCount: 1 });
    await fixture.whenStable();

    const actions = (fixture.nativeElement as HTMLElement).querySelector('td.actions')!;
    expect(actions.querySelector('a')!.getAttribute('href')).toBe('/products/5/stock');
    expect(actions.querySelector('button')).toBeNull();
  });

  it.each([
    ['Entry', 0, '', false],
    ['Entry', 1.5, '', false],
    ['Entry', null, '', false],
    ['Exit', 2147483648, '', false],
    ['Exit', 1, '', true],
    ['Adjustment', -1, 'Contagem', false],
    ['Adjustment', 0, ' ', false],
    ['Adjustment', 0, 'Contagem', true],
  ])('%s de %s com motivo "%s" é válido? %s', (type, quantity, reason, valid) => {
    const { form } = TestBed.createComponent(StockMovementForm).componentInstance as any;

    form.setValue({ type, quantity, reason });

    expect(form.valid).toBe(valid);
  });

  it('envia a movimentação uma vez só e fecha', async () => {
    const form = TestBed.createComponent(StockMovementForm).componentInstance as any;
    form.form.setValue({ type: 'Exit', quantity: 1, reason: ' ' });

    const saving = form.save();
    form.save();
    const request = backend.expectOne('/api/products/5/stock/movements');
    expect(request.request.body).toEqual({ type: 'Exit', quantity: 1, reason: null });
    request.flush({});
    await saving;

    expect(close).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('mantém o formulário aberto com a mensagem quando a API recusa', async () => {
    const form = TestBed.createComponent(MinimumStockForm).componentInstance as any;
    form.form.setValue({ minimum: 0 });

    const saving = form.save();
    backend
      .expectOne('/api/products/5/stock/minimum')
      .flush({ detail: 'Mudou.' }, { status: 409, statusText: 'Conflict' });
    await saving;

    expect(form.error()).toBe('Mudou.');
    expect(close).not.toHaveBeenCalled();
  });
});
