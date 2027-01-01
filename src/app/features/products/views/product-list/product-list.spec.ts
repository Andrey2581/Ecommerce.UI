import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Product } from '../../models/product.model';
import { ProductForm } from '../product-form/product-form';
import { ProductList } from './product-list';

const product = { id: 1, name: 'Suco', categoryId: 7, categoryName: 'Antiga' } as Product;

describe('Produtos', () => {
  let backend: HttpTestingController;
  let permissions: string[];
  let dialogData: object;
  let queryParams: Record<string, string>;

  beforeEach(() => {
    vi.useFakeTimers();
    permissions = ['products.view'];
    queryParams = {};
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { hasPermission: (permission: string) => permissions.includes(permission) },
        },
        {
          provide: ActivatedRoute,
          useFactory: () => ({ snapshot: { queryParamMap: convertToParamMap(queryParams) } }),
        },
        { provide: MAT_DIALOG_DATA, useFactory: () => dialogData },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  const respond = (params: string, items: Product[], totalCount: number) =>
    backend.expectOne(`/api/products?${params}`).flush({ items, totalCount });

  // Os membros são protected porque só o template deveria usá-los.
  const instance = (fixture: ComponentFixture<unknown>) => fixture.componentInstance as any;

  it('envia só os filtros preenchidos e volta à primeira página', () => {
    const list = instance(TestBed.createComponent(ProductList));
    respond('page=1&pageSize=20', [product], 45);
    list.changePage({ pageIndex: 2, pageSize: 20 });
    respond('page=3&pageSize=20', [product], 45);

    list.filters.patchValue({ search: ' su' });
    list.filters.patchValue({ search: ' suco ', isActive: false });
    vi.advanceTimersByTime(300);

    respond('search=suco&isActive=false&page=1&pageSize=20', [product], 1);
    expect(list.products()).toEqual([product]);
  });

  it('abre já filtrada pelo endereço que o painel inicial usa', () => {
    queryParams = { isActive: 'true', lowStock: 'true' };
    const list = instance(TestBed.createComponent(ProductList));

    respond('isActive=true&lowStock=true&page=1&pageSize=20', [product], 1);
    expect(list.filters.getRawValue()).toMatchObject({ isActive: true, lowStock: true });
  });

  it('volta para a última página existente quando a atual esvazia', () => {
    const list = instance(TestBed.createComponent(ProductList));
    respond('page=1&pageSize=20', [product], 41);
    list.changePage({ pageIndex: 2, pageSize: 20 });

    respond('page=3&pageSize=20', [], 40);
    respond('page=2&pageSize=20', [product], 40);

    expect(list.pageIndex()).toBe(1);
    expect(list.loading()).toBe(false);
  });

  it('só permite criar quem também vê as categorias', () => {
    permissions = ['products.view', 'products.edit'];
    const list = instance(TestBed.createComponent(ProductList));
    respond('page=1&pageSize=20', [], 0);

    expect([list.canEdit(), list.canCreate()]).toEqual([true, false]);
  });

  it('mantém no formulário a categoria atual, mesmo inativa', () => {
    const categories = [
      { id: 7, name: 'Antiga', isActive: false },
      { id: 8, name: 'Outra inativa', isActive: false },
      { id: 9, name: 'Ativa', isActive: true },
    ];
    dialogData = { product, categories };
    const form = instance(TestBed.createComponent(ProductForm));

    expect(form.categories.map((category: { id: number }) => category.id)).toEqual([7, 9]);
  });

  it.each([
    [0, false],
    [-1, false],
    [1.999, false],
    [null, false],
    [0.01, true],
    [29.9, true],
  ])('preço %s é válido? %s', (price, valid) => {
    dialogData = { categories: [] };
    const { form } = instance(TestBed.createComponent(ProductForm));

    form.controls.price.setValue(price);

    expect(form.controls.price.valid).toBe(valid);
  });
});
