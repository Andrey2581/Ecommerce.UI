import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { PagedResponse } from '@shared/models/paged-response.model';
import { Observable } from 'rxjs';
import { User, UserInput, UserQuery } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  getAll(query: UserQuery): Observable<PagedResponse<User>> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== null && value !== ''),
    );
    return this.http.get<PagedResponse<User>>(this.url, { params });
  }

  create(user: UserInput & { password: string }): Observable<User> {
    return this.http.post<User>(this.url, user);
  }

  update(id: number, user: UserInput): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, user);
  }

  resetPassword(id: number, newPassword: string): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/password`, { newPassword });
  }

  changeStatus(id: number, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/${isActive ? 'activate' : 'deactivate'}`, null);
  }
}
