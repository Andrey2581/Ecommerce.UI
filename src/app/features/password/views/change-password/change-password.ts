import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { PASSWORD_VALIDATORS } from '@shared/utils/password';
import { PASSWORD_LOCALE } from '../../locale/password.pt-br';

/** Troca a senha de quem está logado. */
@Component({
  selector: 'app-change-password',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink],
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly locale = PASSWORD_LOCALE;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', PASSWORD_VALIDATORS],
    confirmation: ['', [Validators.required, sameAsNewPassword]],
  });

  constructor() {
    const { newPassword, confirmation } = this.form.controls;
    newPassword.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => confirmation.updateValueAndValidity());
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;

    const { currentPassword, newPassword } = this.form.getRawValue();

    this.saving.set(true);
    this.error.set('');
    try {
      await this.auth.changePassword(currentPassword, newPassword);
      this.snackBar.open(this.locale.changed, undefined, { duration: 5000 });
      await this.router.navigateByUrl('/login');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}

function sameAsNewPassword(control: AbstractControl<string>) {
  return control.value === control.parent?.get('newPassword')?.value ? null : { different: true };
}
