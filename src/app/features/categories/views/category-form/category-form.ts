import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { CATEGORIES_LOCALE } from '../../locale/categories.pt-br';
import {
  Category,
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
} from '@shared/models/category.model';
import { CategoryService } from '@shared/services/category.service';

/** Cria ou, se receber uma categoria, edita. Fecha com `true` quando salva. */
@Component({
  selector: 'app-category-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  templateUrl: './category-form.html',
})
export class CategoryForm {
  private readonly service = inject(CategoryService);
  private readonly dialog = inject(MatDialogRef<CategoryForm, boolean>);

  protected readonly category = inject<Category | null>(MAT_DIALOG_DATA);
  protected readonly locale = CATEGORIES_LOCALE;
  protected readonly nameMaxLength = CATEGORY_NAME_MAX_LENGTH;
  protected readonly descriptionMaxLength = CATEGORY_DESCRIPTION_MAX_LENGTH;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    // O pattern recusa nome só com espaços, como a API.
    name: [this.category?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    description: [this.category?.description ?? ''],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const { name, description } = this.form.getRawValue();
    const input = { name, description: description.trim() || null };

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom<unknown>(
        this.category ? this.service.update(this.category.id, input) : this.service.create(input),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
