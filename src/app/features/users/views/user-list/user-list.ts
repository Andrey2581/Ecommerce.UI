import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PaginatorIntl } from '@shared/locale/paginator-intl';
import { PagedResponse } from '@shared/models/paged-response.model';
import { apiErrorMessage } from '@shared/utils/api-error';
import { catchError, debounceTime, EMPTY, firstValueFrom, Subject, switchMap } from 'rxjs';
import { USERS_LOCALE } from '../../locale/users.pt-br';
import { User } from '../../models/user.model';
import { UserService } from '../../services/user.service';
import { PasswordForm } from '../password-form/password-form';
import { UserForm } from '../user-form/user-form';

@Component({
  selector: 'app-user-list',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
    ReactiveFormsModule,
  ],
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntl }],
  templateUrl: './user-list.html',
})
export class UserList {
  private readonly service = inject(UserService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly reload = new Subject<void>();

  protected readonly locale = USERS_LOCALE;
  protected readonly columns = ['name', 'email', 'roles', 'status', 'actions'];
  protected readonly users = signal<User[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly filters = inject(FormBuilder).group({
    search: '',
    isActive: null as boolean | null,
  });

  constructor() {
    this.reload
      .pipe(
        // O switchMap descarta a resposta de um filtro que já mudou.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.fetch().pipe(
            catchError((error) => {
              this.loading.set(false);
              this.error.set(apiErrorMessage(error));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((response) => this.show(response));

    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.pageIndex.set(0);
      this.load();
    });

    this.load();
  }

  protected load(): void {
    this.reload.next();
  }

  protected changePage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  protected roleNames(user: User): string {
    return user.roles.map((role) => role.name).join(', ');
  }

  protected async openForm(user?: User): Promise<void> {
    const dialog = this.dialog.open(UserForm, { data: user, width: '600px' });

    if (await firstValueFrom(dialog.afterClosed())) this.load();
  }

  protected async openPasswordForm(user: User): Promise<void> {
    const dialog = this.dialog.open(PasswordForm, { data: user, width: '600px' });

    if (await firstValueFrom(dialog.afterClosed())) this.notify(this.locale.passwordChanged);
  }

  protected async toggleStatus(user: User): Promise<void> {
    try {
      await firstValueFrom(this.service.changeStatus(user.id, !user.isActive));
      this.load();
    } catch (error) {
      this.notify(apiErrorMessage(error));
    }
  }

  private fetch() {
    const { search, isActive } = this.filters.getRawValue();

    return this.service.getAll({
      search: search?.trim() ?? '',
      isActive,
      page: this.pageIndex() + 1,
      pageSize: this.pageSize(),
    });
  }

  private show({ items, totalCount }: PagedResponse<User>): void {
    // A página pode ter esvaziado, por exemplo ao inativar o último item de um filtro.
    if (!items.length && totalCount) {
      this.pageIndex.set(Math.ceil(totalCount / this.pageSize()) - 1);
      this.load();
      return;
    }

    this.users.set(items);
    this.totalCount.set(totalCount);
    if (!totalCount) this.pageIndex.set(0);
    this.loading.set(false);
  }

  private notify(message: string): void {
    this.snackBar.open(message, undefined, { duration: 5000 });
  }
}
