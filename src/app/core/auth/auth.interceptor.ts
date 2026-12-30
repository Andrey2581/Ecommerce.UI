import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '@env/environment';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

// Nestes endpoints um 401 não significa token vencido.
const SESSION_URLS = ['login', 'refresh', 'logout'].map((p) => `${environment.apiUrl}/auth/${p}`);

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${environment.apiUrl}/`) || SESSION_URLS.includes(request.url)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const send = () =>
    next(request.clone({ setHeaders: { Authorization: `Bearer ${auth.token()}` } }));

  return send().pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error);

      return from(auth.refresh()).pipe(
        switchMap((renewed) => {
          if (renewed) return send();

          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
          return throwError(() => error);
        }),
      );
    }),
  );
};
