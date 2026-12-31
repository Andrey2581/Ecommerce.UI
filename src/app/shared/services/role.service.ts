import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Permission, Role, RoleInput } from '../models/role.model';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/roles`;

  getAll(): Observable<Role[]> {
    return this.http.get<Role[]>(this.url);
  }

  getPermissions(): Observable<Permission[]> {
    return this.http.get<Permission[]>(`${this.url}/permissions`);
  }

  create(role: RoleInput): Observable<Role> {
    return this.http.post<Role>(this.url, role);
  }

  update(id: number, role: RoleInput): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, role);
  }
}
