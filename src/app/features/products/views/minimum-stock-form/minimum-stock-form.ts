import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { STOCK_LOCALE } from '../../locale/stock.pt-br';
import { Product } from '../../models/product.model';
import { STOCK_QUANTITY_MAX } from '../../models/stock.model';
import { StockService } from '../../services/stock.service';

/** Altera o estoque mínimo. Fecha com `true` quando salva. */
@Component({
  selector: 'app-minimum-stock-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  templateUrl: './minimum-stock-form.html',
})
export class MinimumStockForm {
  private readonly service = inject(StockService);
  private readonly dialog = inject(MatDialogRef<MinimumStockForm, boolean>);

  protected readonly product = inject<Product>(MAT_DIALOG_DATA);
  protected readonly locale = STOCK_LOCALE;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    minimum: [
      this.product.minimumStock as number | null,
      [Validators.required, Validators.pattern(/^\d+$/), Validators.max(STOCK_QUANTITY_MAX)],
    ],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service.setMinimum(this.product.id, this.form.getRawValue().minimum!),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
