import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Permission, Role } from '@shared/models/role.model';
import { RoleService } from '@shared/services/role.service';
import { apiErrorMessage } from '@shared/utils/api-error';
import { firstValueFrom, forkJoin } from 'rxjs';
import { ROLES_LOCALE } from '../../locale/roles.pt-br';
import { RoleForm, RoleFormData } from '../role-form/role-form';

@Component({
  selector: 'app-role-list',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatTableModule, MatTooltipModule],
  templateUrl: './role-list.html',
})
export class RoleList {
  private readonly service = inject(RoleService);
  private readonly dialog = inject(MatDialog);

  protected readonly locale = ROLES_LOCALE;
  protected readonly columns = ['name', 'permissions', 'actions'];
  protected readonly roles = signal<Role[]>([]);
  protected readonly permissions = signal<Permission[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const { roles, permissions } = await firstValueFrom(
        forkJoin({ roles: this.service.getAll(), permissions: this.service.getPermissions() }),
      );
      this.roles.set(roles);
      this.permissions.set(permissions);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected describe(role: Role): string {
    if (role.isAdministrator) return this.locale.fullAccess;

    return (
      this.permissions()
        .filter((permission) => role.permissions.includes(permission.code))
        .map((permission) => permission.description)
        .join(' · ') || this.locale.noPermissions
    );
  }

  protected async openForm(role?: Role): Promise<void> {
    const data: RoleFormData = { role, permissions: this.permissions() };
    const dialog = this.dialog.open(RoleForm, { data, width: '600px' });

    if (await firstValueFrom(dialog.afterClosed())) await this.load();
  }
}
