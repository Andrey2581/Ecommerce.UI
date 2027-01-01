import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { CategoryService } from '@shared/services/category.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { HOME_LOCALE } from '../../locale/home.pt-br';
import { RecentMovement } from '../../models/recent-movement.model';
import { DashboardService } from '../../services/dashboard.service';

interface Tile {
  label: string;
  icon: string;
  route: string;
  value: number;
  filters?: Record<string, boolean>;
  alert?: boolean;
}

const ACTIVE = { isActive: true };
const LOW_STOCK = { isActive: true, lowStock: true };

@Component({
  selector: 'app-home',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    RouterLink,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly auth = inject(AuthService);
  private readonly dashboard = inject(DashboardService);
  private readonly categories = inject(CategoryService);

  protected readonly locale = HOME_LOCALE;
  protected readonly user = this.auth.user;
  protected readonly columns = ['product', 'change', 'user', 'date'];
  protected readonly tiles = signal<Tile[]>([]);
  /** Nulo para quem não pode ver o estoque. */
  protected readonly movements = signal<RecentMovement[] | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly canViewProducts = computed(() => this.auth.hasPermission('products.view'));

  constructor() {
    this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [products, categories, movements] = await Promise.all([
        this.canViewProducts() ? this.productTiles() : [],
        this.auth.hasPermission('categories.view') ? this.categoryTiles() : [],
        this.auth.hasPermission('stock.view')
          ? firstValueFrom(this.dashboard.getRecentMovements())
          : null,
      ]);
      this.tiles.set([...products, ...categories]);
      this.movements.set(movements);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async productTiles(): Promise<Tile[]> {
    const [active, lowStock] = await Promise.all(
      [ACTIVE, LOW_STOCK].map((filters) => firstValueFrom(this.dashboard.countProducts(filters))),
    );
    const { activeProducts, lowStock: lowStockLabel } = this.locale;

    return [
      {
        label: activeProducts,
        icon: 'inventory_2',
        route: '/products',
        filters: ACTIVE,
        value: active,
      },
      {
        label: lowStockLabel,
        icon: 'warning',
        route: '/products',
        filters: LOW_STOCK,
        value: lowStock,
        alert: lowStock > 0,
      },
    ];
  }

  private async categoryTiles(): Promise<Tile[]> {
    const categories = await firstValueFrom(this.categories.getAll());

    return [
      {
        label: this.locale.activeCategories,
        icon: 'category',
        route: '/categories',
        value: categories.filter((category) => category.isActive).length,
      },
    ];
  }
}
