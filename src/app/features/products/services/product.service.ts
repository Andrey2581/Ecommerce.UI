import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { PagedResponse } from '@shared/models/paged-response.model';
import { Observable } from 'rxjs';
import { Product, ProductInput, ProductQuery } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/products`;

  getAll(query: ProductQuery): Observable<PagedResponse<Product>> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== null && value !== ''),
    );
    return this.http.get<PagedResponse<Product>>(this.url, { params });
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.url}/${id}`);
  }

  create(product: ProductInput): Observable<Product> {
    return this.http.post<Product>(this.url, product);
  }

  update(id: number, product: ProductInput): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, product);
  }

  changeStatus(id: number, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/${isActive ? 'activate' : 'deactivate'}`, null);
  }
}
