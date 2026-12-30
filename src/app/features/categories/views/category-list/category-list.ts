import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '@core/auth/auth.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { CATEGORIES_LOCALE } from '../../locale/categories.pt-br';
import { Category } from '../../models/category.model';
import { CategoryService } from '../../services/category.service';
import { CategoryForm } from '../category-form/category-form';

@Component({
  selector: 'app-category-list',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatTableModule, MatTooltipModule],
  templateUrl: './category-list.html',
  styleUrl: './category-list.scss',
})
export class CategoryList {
  private readonly service = inject(CategoryService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly locale = CATEGORIES_LOCALE;
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly canEdit = computed(() => this.auth.hasPermission('categories.edit'));
  protected readonly columns = computed(() => [
    'name',
    'description',
    'status',
    ...(this.canEdit() ? ['actions'] : []),
  ]);

  constructor() {
    this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.categories.set(await firstValueFrom(this.service.getAll()));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async openForm(category?: Category): Promise<void> {
    const dialog = this.dialog.open(CategoryForm, { data: category, width: '600px' });

    if (await firstValueFrom(dialog.afterClosed())) await this.load();
  }

  protected async toggleStatus(category: Category): Promise<void> {
    try {
      await firstValueFrom(this.service.changeStatus(category.id, !category.isActive));
      await this.load();
    } catch (error) {
      this.snackBar.open(apiErrorMessage(error), undefined, { duration: 5000 });
    }
  }
}
