import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Category, CategoryInput } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/categories`;

  getAll(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url);
  }

  create(category: CategoryInput): Observable<Category> {
    return this.http.post<Category>(this.url, category);
  }

  update(id: number, category: CategoryInput): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, category);
  }

  changeStatus(id: number, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/${isActive ? 'activate' : 'deactivate'}`, null);
  }
}
