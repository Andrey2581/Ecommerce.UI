import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { PaginatorIntl } from '@shared/locale/paginator-intl';
import { Category } from '@shared/models/category.model';
import { PagedResponse } from '@shared/models/paged-response.model';
import { CategoryService } from '@shared/services/category.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { catchError, debounceTime, EMPTY, firstValueFrom, Subject, switchMap } from 'rxjs';
import { PRODUCTS_LOCALE } from '../../locale/products.pt-br';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { ProductForm, ProductFormData } from '../product-form/product-form';

@Component({
  selector: 'app-product-list',
  imports: [
    CurrencyPipe,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  // Aqui, e não na raiz, para o paginador não pesar no carregamento inicial.
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntl }],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  private readonly service = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly reload = new Subject<void>();

  protected readonly locale = PRODUCTS_LOCALE;
  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly canEdit = computed(() => this.auth.hasPermission('products.edit'));
  protected readonly canViewStock = computed(() => this.auth.hasPermission('stock.view'));
  protected readonly canViewCategories = computed(() => this.auth.hasPermission('categories.view'));
  // Sem ver as categorias não há como escolher uma para o produto novo.
  protected readonly canCreate = computed(() => this.canEdit() && this.canViewCategories());
  protected readonly columns = computed(() => [
    'name',
    'sku',
    'category',
    'price',
    'stock',
    'status',
    ...(this.canEdit() || this.canViewStock() ? ['actions'] : []),
  ]);

  // O painel inicial abre a lista já filtrada pelo endereço.
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly filters = inject(FormBuilder).group({
    search: '',
    categoryId: null as number | null,
    isActive: (this.params.get('isActive') === 'true' || null) as boolean | null,
    lowStock: this.params.get('lowStock') === 'true',
  });

  constructor() {
    this.reload
      .pipe(
        // O switchMap descarta a resposta de um filtro que já mudou.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.fetch().pipe(
            catchError((error) => {
              this.loading.set(false);
              this.error.set(apiErrorMessage(error));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((response) => this.show(response));

    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.pageIndex.set(0);
      this.load();
    });

    this.load();
    if (this.canViewCategories()) this.loadCategories();
  }

  protected load(): void {
    this.reload.next();
  }

  protected changePage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected async openForm(product?: Product): Promise<void> {
    const data: ProductFormData = { product, categories: this.categories() };
    const dialog = this.dialog.open(ProductForm, { data, width: '800px', maxWidth: '95vw' });

    if (await firstValueFrom(dialog.afterClosed())) this.load();
  }

  protected async toggleStatus(product: Product): Promise<void> {
    try {
      await firstValueFrom(this.service.changeStatus(product.id, !product.isActive));
      this.load();
    } catch (error) {
      this.showError(error);
    }
  }

  private fetch() {
    const { search, categoryId, isActive, lowStock } = this.filters.getRawValue();

    return this.service.getAll({
      search: search?.trim() ?? '',
      categoryId,
      isActive,
      lowStock: lowStock || null,
      page: this.pageIndex() + 1,
      pageSize: this.pageSize(),
    });
  }

  private show({ items, totalCount }: PagedResponse<Product>): void {
    // A página pode ter esvaziado, por exemplo ao inativar o último item de um filtro.
    if (!items.length && totalCount) {
      this.pageIndex.set(Math.ceil(totalCount / this.pageSize()) - 1);
      this.load();
      return;
    }

    this.products.set(items);
    this.totalCount.set(totalCount);
    if (!totalCount) this.pageIndex.set(0);
    this.loading.set(false);
  }

  private async loadCategories(): Promise<void> {
    try {
      this.categories.set(await firstValueFrom(this.categoryService.getAll()));
    } catch (error) {
      this.showError(error);
    }
  }

  private showError(error: unknown): void {
    this.snackBar.open(apiErrorMessage(error), undefined, { duration: 5000 });
  }
}
