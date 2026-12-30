import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Category } from '@shared/models/category.model';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { PRODUCTS_LOCALE } from '../../locale/products.pt-br';
import {
  Product,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SKU_MAX_LENGTH,
} from '../../models/product.model';
import { ProductService } from '../../services/product.service';

export interface ProductFormData {
  product?: Product;
  categories: Category[];
}

/** Cria ou, se receber um produto, edita. Fecha com `true` quando salva. */
@Component({
  selector: 'app-product-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './product-form.html',
})
export class ProductForm {
  private readonly service = inject(ProductService);
  private readonly dialog = inject(MatDialogRef<ProductForm, boolean>);
  private readonly data = inject<ProductFormData>(MAT_DIALOG_DATA);

  protected readonly product = this.data.product;
  protected readonly categories = categoryOptions(this.data);
  protected readonly locale = PRODUCTS_LOCALE;
  protected readonly nameMaxLength = PRODUCT_NAME_MAX_LENGTH;
  protected readonly descriptionMaxLength = PRODUCT_DESCRIPTION_MAX_LENGTH;
  protected readonly skuMaxLength = PRODUCT_SKU_MAX_LENGTH;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    // O pattern recusa texto só com espaços, como a API.
    name: [this.product?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    sku: [this.product?.sku ?? '', [Validators.required, Validators.pattern(/\S/)]],
    price: [
      this.product?.price ?? (null as number | null),
      // 13 dígitos é o que o JavaScript representa sem perder os centavos.
      [Validators.required, Validators.min(0.01), Validators.pattern(/^\d{1,13}(\.\d{1,2})?$/)],
    ],
    categoryId: [this.product?.categoryId ?? (null as number | null), Validators.required],
    description: [this.product?.description ?? ''],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const { name, sku, price, categoryId, description } = this.form.getRawValue();
    const input = {
      name,
      sku,
      price: price!,
      categoryId: categoryId!,
      description: description.trim() || null,
    };

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom<unknown>(
        this.product ? this.service.update(this.product.id, input) : this.service.create(input),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}

// A API só aceita categorias ativas, mas o produto pode continuar na que já tem.
function categoryOptions({ product, categories }: ProductFormData): { id: number; name: string }[] {
  const options = categories.filter((c) => c.isActive || c.id === product?.categoryId);

  return product && !options.some((c) => c.id === product.categoryId)
    ? [{ id: product.categoryId, name: product.categoryName }, ...options]
    : options;
}
