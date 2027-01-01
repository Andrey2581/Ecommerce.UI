import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { PagedResponse } from '@shared/models/paged-response.model';
import { Observable } from 'rxjs';
import { AccessLog, AccessLogQuery } from '../models/access-log.model';

@Injectable({ providedIn: 'root' })
export class AccessLogService {
  private readonly http = inject(HttpClient);

  getAll(query: AccessLogQuery): Observable<PagedResponse<AccessLog>> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== null && value !== ''),
    );
    return this.http.get<PagedResponse<AccessLog>>(`${environment.apiUrl}/access-logs`, { params });
  }
}
