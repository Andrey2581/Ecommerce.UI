import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { Permission, Role, ROLE_NAME_MAX_LENGTH } from '@shared/models/role.model';
import { RoleService } from '@shared/services/role.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom } from 'rxjs';
import { ROLES_LOCALE } from '../../locale/roles.pt-br';

export interface RoleFormData {
  role?: Role;
  permissions: Permission[];
}

/** Cria ou, se receber um perfil, edita. Fecha com `true` quando salva. */
@Component({
  selector: 'app-role-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatListModule,
    ReactiveFormsModule,
  ],
  templateUrl: './role-form.html',
})
export class RoleForm {
  private readonly service = inject(RoleService);
  private readonly dialog = inject(MatDialogRef<RoleForm, boolean>);
  private readonly data = inject<RoleFormData>(MAT_DIALOG_DATA);

  protected readonly role = this.data.role;
  protected readonly permissions = this.data.permissions;
  protected readonly locale = ROLES_LOCALE;
  protected readonly nameMaxLength = ROLE_NAME_MAX_LENGTH;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    // O pattern recusa nome só com espaços, como a API.
    name: [this.role?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    permissions: [this.role?.permissions ?? []],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const input = this.form.getRawValue();

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom<unknown>(
        this.role ? this.service.update(this.role.id, input) : this.service.create(input),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
