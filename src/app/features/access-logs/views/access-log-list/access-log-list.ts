import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PaginatorIntl } from '@shared/locale/paginator-intl';
import { apiErrorMessage } from '@shared/utils/api-error';
import { catchError, debounceTime, EMPTY, Subject, switchMap } from 'rxjs';
import { ACCESS_LOGS_LOCALE } from '../../locale/access-logs.pt-br';
import { AccessEvent, AccessLog } from '../../models/access-log.model';
import { AccessLogService } from '../../services/access-log.service';
import { describeBrowser } from '../../utils/describe-browser';

@Component({
  selector: 'app-access-log-list',
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
    ReactiveFormsModule,
  ],
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntl }],
  templateUrl: './access-log-list.html',
})
export class AccessLogList {
  private readonly service = inject(AccessLogService);
  private readonly reload = new Subject<void>();

  protected readonly locale = ACCESS_LOGS_LOCALE;
  protected readonly eventLabels: Record<string, string> = ACCESS_LOGS_LOCALE.events;
  protected readonly events = Object.keys(ACCESS_LOGS_LOCALE.events);
  protected readonly describeBrowser = describeBrowser;
  protected readonly columns = ['user', 'event', 'date', 'ipAddress', 'device'];
  protected readonly logs = signal<AccessLog[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly filters = inject(FormBuilder).group({
    search: '',
    event: null as AccessEvent | null,
    from: '',
    to: '',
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
      .subscribe(({ items, totalCount }) => {
        this.logs.set(items);
        this.totalCount.set(totalCount);
        this.loading.set(false);
      });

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

  private fetch() {
    const { search, event, from, to } = this.filters.getRawValue();

    return this.service.getAll({
      search: search?.trim() ?? '',
      event,
      from: startOfDay(from),
      // A API não inclui o fim do período: vai até o começo do dia seguinte.
      to: startOfDay(to, 1),
      page: this.pageIndex() + 1,
      pageSize: this.pageSize(),
    });
  }
}

/** Começo do dia no fuso de quem está usando; nulo se a data estiver vazia ou pela metade. */
function startOfDay(day: string | null, daysLater = 0): string | null {
  const date = new Date(`${day}T00:00:00`);
  date.setDate(date.getDate() + daysLater);
  return isNaN(date.getTime()) ? null : date.toISOString();
}
