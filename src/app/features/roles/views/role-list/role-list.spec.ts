import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RoleForm } from '../role-form/role-form';
import { RoleList } from './role-list';

const permissions = [
  { code: 'stock.edit', description: 'Movimentar' },
  { code: 'stock.view', description: 'Ver estoque' },
];
const role = { id: 2, name: 'Estoque', isAdministrator: false, permissions: ['stock.view'] };

describe('Perfis', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { role, permissions } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('descreve as permissões e não oferece editar o administrador', async () => {
    const fixture = TestBed.createComponent(RoleList);
    backend
      .expectOne('/api/roles')
      .flush([{ id: 1, name: 'Administrador', isAdministrator: true, permissions: [] }, role]);
    backend.expectOne('/api/roles/permissions').flush(permissions);
    await fixture.whenStable();

    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll('tr.mat-mdc-row')];
    expect(
      rows.map((row) => row.querySelector('.mat-column-permissions')!.textContent!.trim()),
    ).toEqual(['Acesso total', 'Ver estoque']);
    expect(rows.map((row) => !!row.querySelector('button'))).toEqual([false, true]);
  });

  it('abre com as permissões atuais marcadas e envia as escolhidas', async () => {
    const fixture = TestBed.createComponent(RoleForm);
    await fixture.whenStable();
    const options = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      'mat-list-option',
    );
    expect([...options].map((option) => option.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
    ]);

    options[0].click();
    const saving = (fixture.componentInstance as any).save();
    const request = backend.expectOne({ method: 'PUT', url: '/api/roles/2' });
    request.flush(null);
    await saving;

    expect(request.request.body.name).toBe('Estoque');
    expect(request.request.body.permissions.sort()).toEqual(['stock.edit', 'stock.view']);
  });
});
