import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { apiErrorMessage } from '@shared/utils/api-error';
import { PASSWORD_VALIDATORS } from '@shared/utils/password';
import { firstValueFrom } from 'rxjs';
import { USERS_LOCALE } from '../../locale/users.pt-br';
import { User } from '../../models/user.model';
import { UserService } from '../../services/user.service';

/** Define uma senha nova para outro usuário. Fecha com `true` quando salva. */
@Component({
  selector: 'app-password-form',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  templateUrl: './password-form.html',
})
export class PasswordForm {
  private readonly service = inject(UserService);
  private readonly dialog = inject(MatDialogRef<PasswordForm, boolean>);

  protected readonly user = inject<User>(MAT_DIALOG_DATA);
  protected readonly locale = USERS_LOCALE;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', PASSWORD_VALIDATORS],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service.resetPassword(this.user.id, this.form.getRawValue().password),
      );
      this.dialog.close(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
