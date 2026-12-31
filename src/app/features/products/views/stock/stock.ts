import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { PaginatorIntl } from '@shared/locale/paginator-intl';
import { apiErrorMessage } from '@shared/utils/api-error';
import { catchError, EMPTY, firstValueFrom, forkJoin, Subject, switchMap } from 'rxjs';
import { STOCK_LOCALE } from '../../locale/stock.pt-br';
import { Product } from '../../models/product.model';
import { StockMovement } from '../../models/stock.model';
import { ProductService } from '../../services/product.service';
import { StockService } from '../../services/stock.service';
import { MinimumStockForm } from '../minimum-stock-form/minimum-stock-form';
import { StockMovementForm } from '../stock-movement-form/stock-movement-form';

@Component({
  selector: 'app-stock',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule,
    RouterLink,
  ],
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntl }],
  templateUrl: './stock.html',
  styleUrl: './stock.scss',
})
export class Stock {
  private readonly productService = inject(ProductService);
  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly reload = new Subject<void>();
  private readonly productId = Number(inject(ActivatedRoute).snapshot.params['id']);

  protected readonly locale = STOCK_LOCALE;
  protected readonly typeLabels: Record<string, string> = STOCK_LOCALE.types;
  protected readonly columns = ['date', 'type', 'change', 'balance', 'reason', 'user'];
  protected readonly product = signal<Product | null>(null);
  protected readonly movements = signal<StockMovement[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly canEdit = computed(() => this.auth.hasPermission('stock.edit'));

  constructor() {
    this.reload
      .pipe(
        // O switchMap descarta a resposta de uma página que já mudou.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          // Juntos, para o saldo do topo combinar com o histórico.
          return forkJoin({
            product: this.productService.getById(this.productId),
            history: this.stockService.getMovements(
              this.productId,
              this.pageIndex() + 1,
              this.pageSize(),
            ),
          }).pipe(
            catchError((error) => {
              this.loading.set(false);
              this.error.set(apiErrorMessage(error));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ product, history }) => {
        this.product.set(product);
        this.movements.set(history.items);
        this.totalCount.set(history.totalCount);
        this.loading.set(false);
      });

    this.load();
  }

  protected load(): void {
    this.reload.next();
  }

  protected changePage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected async openForm(form: 'movement' | 'minimum'): Promise<void> {
    const config = { data: this.product(), width: '600px' };
    const dialog =
      form === 'movement'
        ? this.dialog.open<unknown, unknown, boolean>(StockMovementForm, config)
        : this.dialog.open<unknown, unknown, boolean>(MinimumStockForm, config);

    // A movimentação nova aparece na primeira página.
    if (await firstValueFrom(dialog.afterClosed())) this.pageIndex.set(0);
    // Recarrega até ao cancelar: a API pode ter recusado porque outra pessoa mudou o saldo.
    this.load();
  }
}
