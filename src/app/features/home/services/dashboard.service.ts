import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { PagedResponse } from '@shared/models/paged-response.model';
import { map, Observable } from 'rxjs';
import { RecentMovement } from '../models/recent-movement.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/products`;

  /** O total da própria listagem, para o número ser sempre igual ao da lista que abre ao clicar. */
  countProducts(filters: Record<string, boolean>): Observable<number> {
    return this.http
      .get<PagedResponse<unknown>>(this.url, { params: { ...filters, pageSize: 1 } })
      .pipe(map((response) => response.totalCount));
  }

  getRecentMovements(): Observable<RecentMovement[]> {
    return this.http.get<RecentMovement[]>(`${this.url}/stock/movements/recent`);
  }
}
