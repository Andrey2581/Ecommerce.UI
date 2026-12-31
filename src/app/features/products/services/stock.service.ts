import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { PagedResponse } from '@shared/models/paged-response.model';
import { Observable } from 'rxjs';
import { StockMovement, StockMovementInput } from '../models/stock.model';

@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);

  getMovements(
    productId: number,
    page: number,
    pageSize: number,
  ): Observable<PagedResponse<StockMovement>> {
    return this.http.get<PagedResponse<StockMovement>>(`${this.url(productId)}/movements`, {
      params: { page, pageSize },
    });
  }

  move(productId: number, movement: StockMovementInput): Observable<StockMovement> {
    return this.http.post<StockMovement>(`${this.url(productId)}/movements`, movement);
  }

  setMinimum(productId: number, minimumQuantity: number): Observable<void> {
    return this.http.put<void>(`${this.url(productId)}/minimum`, { minimumQuantity });
  }

  private url(productId: number): string {
    return `${environment.apiUrl}/products/${productId}/stock`;
  }
}
