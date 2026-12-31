import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { User } from '../../models/user.model';
import { PasswordForm } from '../password-form/password-form';
import { UserForm } from '../user-form/user-form';
import { UserList } from './user-list';

const user: User = {
  id: 3,
  name: 'Ana',
  email: 'ana@a.com',
  isActive: true,
  roles: [{ id: 2, name: 'Vendas' }],
};
const roles = [
  { id: 1, name: 'Administrador', isAdministrator: true, permissions: [] },
  { id: 2, name: 'Vendas', isAdministrator: false, permissions: [] },
];

describe('Usuários', () => {
  let backend: HttpTestingController;
  let dialogData: User | null;
  const close = vi.fn();

  beforeEach(() => {
    close.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useFactory: () => dialogData },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  it('envia só os filtros preenchidos', () => {
    vi.useFakeTimers();
    const list = TestBed.createComponent(UserList).componentInstance as any;
    backend.expectOne('/api/users?page=1&pageSize=20').flush({ items: [user], totalCount: 1 });

    list.filters.patchValue({ search: ' ana ', isActive: false });
    vi.advanceTimersByTime(300);

    backend
      .expectOne('/api/users?search=ana&isActive=false&page=1&pageSize=20')
      .flush({ items: [], totalCount: 0 });
    expect(list.users()).toEqual([]);
  });

  it('cria com senha', async () => {
    dialogData = null;
    const form = TestBed.createComponent(UserForm).componentInstance as any;
    backend.expectOne('/api/roles').flush(roles);
    form.form.setValue({ name: 'Ana', email: 'ana@a.com', password: '1234567', roleIds: [2] });
    expect(form.form.valid).toBe(false);
    form.form.patchValue({ password: '12345678' });

    const saving = form.save();
    const request = backend.expectOne({ method: 'POST', url: '/api/users' });
    request.flush(user);
    await saving;

    expect(request.request.body).toEqual({
      name: 'Ana',
      email: 'ana@a.com',
      password: '12345678',
      roleIds: [2],
    });
    expect(close).toHaveBeenCalledWith(true);
  });

  it('edita mantendo os perfis e sem enviar senha', async () => {
    dialogData = user;
    const form = TestBed.createComponent(UserForm).componentInstance as any;
    backend.expectOne('/api/roles').flush(roles);

    const saving = form.save();
    const request = backend.expectOne({ method: 'PUT', url: '/api/users/3' });
    request.flush(null);
    await saving;

    expect(request.request.body).toEqual({ name: 'Ana', email: 'ana@a.com', roleIds: [2] });
  });

  it('não deixa salvar sem ter carregado os perfis', async () => {
    dialogData = user;
    const fixture = TestBed.createComponent(UserForm);
    backend.expectOne('/api/roles').flush(null, { status: 500, statusText: 'Erro' });
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(true);
    expect(page.querySelector('.form-error')).not.toBeNull();
  });

  it('redefine a senha', async () => {
    dialogData = user;
    const form = TestBed.createComponent(PasswordForm).componentInstance as any;
    form.form.setValue({ password: 'nova-senha' });

    const saving = form.save();
    const request = backend.expectOne({ method: 'PUT', url: '/api/users/3/password' });
    request.flush(null);
    await saving;

    expect(request.request.body).toEqual({ newPassword: 'nova-senha' });
  });
});
