import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { STOCK_LOCALE } from '../../locale/stock.pt-br';
import { Product } from '../../models/product.model';
import {
  STOCK_QUANTITY_MAX,
  STOCK_REASON_MAX_LENGTH,
  StockMovementType,
} from '../../models/stock.model';
import { StockService } from '../../services/stock.service';

/** Registra uma entrada, saída ou ajuste. Fecha com `true` quando salva. */
@Component({
  selector: 'app-stock-movement-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './stock-movement-form.html',
})
export class StockMovementForm {
  private readonly service = inject(StockService);
  private readonly dialog = inject(MatDialogRef<StockMovementForm, boolean>);

  protected readonly product = inject<Product>(MAT_DIALOG_DATA);
  protected readonly locale = STOCK_LOCALE;
  protected readonly types: StockMovementType[] = ['Entry', 'Exit', 'Adjustment'];
  protected readonly reasonMaxLength = STOCK_REASON_MAX_LENGTH;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    type: 'Entry' as StockMovementType,
    quantity: null as number | null,
    reason: '',
  });

  constructor() {
    const { type } = this.form.controls;
    this.setRules(type.value);
    type.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.setRules(value));
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const { type, quantity, reason } = this.form.getRawValue();

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service.move(this.product.id, {
          type,
          quantity: quantity!,
          reason: reason.trim() || null,
        }),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  // Só o ajuste aceita zero e exige motivo, como na API.
  private setRules(type: StockMovementType): void {
    const { quantity, reason } = this.form.controls;
    const isAdjustment = type === 'Adjustment';

    quantity.setValidators([
      Validators.required,
      Validators.pattern(/^\d+$/),
      Validators.min(isAdjustment ? 0 : 1),
      Validators.max(STOCK_QUANTITY_MAX),
    ]);
    reason.setValidators(isAdjustment ? [Validators.required, Validators.pattern(/\S/)] : null);
    quantity.updateValueAndValidity();
    reason.updateValueAndValidity();
  }
}
