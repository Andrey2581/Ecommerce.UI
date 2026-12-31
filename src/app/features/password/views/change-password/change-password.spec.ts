import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { ChangePassword } from './change-password';

describe('Trocar senha', () => {
  const changePassword = vi.fn();
  let page: any;

  beforeEach(() => {
    changePassword.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { changePassword } }],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    page = TestBed.createComponent(ChangePassword).componentInstance;
    page.form.setValue({
      currentPassword: 'atual',
      newPassword: 'nova-senha',
      confirmation: 'nova-senha',
    });
  });

  it('exige confirmação igual, mesmo se a senha nova mudar depois', async () => {
    expect(page.form.valid).toBe(true);

    page.form.patchValue({ newPassword: 'outra-senha' });
    await page.save();

    expect(page.form.controls.confirmation.valid).toBe(false);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('vai ao login depois de trocar', async () => {
    await page.save();

    expect(changePassword).toHaveBeenCalledWith('atual', 'nova-senha');
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('fica na tela com a mensagem quando a API recusa', async () => {
    const errors = { CurrentPassword: ['Senha atual incorreta.'] };
    changePassword.mockRejectedValue(new HttpErrorResponse({ status: 400, error: { errors } }));

    await page.save();

    expect(page.error()).toBe('Senha atual incorreta.');
    expect(TestBed.inject(Router).navigateByUrl).not.toHaveBeenCalled();
  });
});
