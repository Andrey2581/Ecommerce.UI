import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Role } from '@shared/models/role.model';
import { RoleService } from '@shared/services/role.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { PASSWORD_VALIDATORS } from '@shared/utils/password';
import { firstValueFrom } from 'rxjs';
import { USERS_LOCALE } from '../../locale/users.pt-br';
import { User, USER_EMAIL_MAX_LENGTH, USER_NAME_MAX_LENGTH } from '../../models/user.model';
import { UserService } from '../../services/user.service';

/** Cria ou, se receber um usuário, edita. Fecha com `true` quando salva. */
@Component({
  selector: 'app-user-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './user-form.html',
})
export class UserForm {
  private readonly service = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly dialog = inject(MatDialogRef<UserForm, boolean>);

  protected readonly user = inject<User | null>(MAT_DIALOG_DATA);
  protected readonly locale = USERS_LOCALE;
  protected readonly nameMaxLength = USER_NAME_MAX_LENGTH;
  protected readonly emailMaxLength = USER_EMAIL_MAX_LENGTH;
  // Vazio até carregar; sempre existe ao menos o perfil de administrador.
  protected readonly roles = signal<Role[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    // O pattern recusa nome só com espaços, como a API.
    name: [this.user?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    email: [this.user?.email ?? '', [Validators.required, Validators.email]],
    // Na edição a senha não aparece: ela tem a própria tela.
    password: ['', this.user ? [] : PASSWORD_VALIDATORS],
    roleIds: [this.user?.roles.map((role) => role.id) ?? []],
  });

  constructor() {
    this.loadRoles();
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const { password, ...input } = this.form.getRawValue();

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom<unknown>(
        this.user
          ? this.service.update(this.user.id, input)
          : this.service.create({ ...input, password }),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private async loadRoles(): Promise<void> {
    try {
      this.roles.set(await firstValueFrom(this.roleService.getAll()));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    }
  }
}
