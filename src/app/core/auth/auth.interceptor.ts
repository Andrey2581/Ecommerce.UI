import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '@env/environment';
import { tap } from 'rxjs';
import { AuthService } from './auth.service';

// Nestes endpoints um 401 não significa que a sessão acabou no meio do uso.
const SESSION_URLS = ['login', 'session', 'logout'].map((p) => `${environment.apiUrl}/auth/${p}`);

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${environment.apiUrl}/`)) return next(request);

  const auth = inject(AuthService);
  const router = inject(Router);

  // O gateway recusa gravações sem este cabeçalho, que outro site não consegue enviar.
  return next(request.clone({ setHeaders: { 'X-CSRF': '1' } })).pipe(
    tap({
      error: (error: HttpErrorResponse) => {
        if (SESSION_URLS.includes(request.url)) return;

        if (error.status === 401) {
          // Várias requisições podem falhar juntas: só a primeira leva ao login.
          if (!auth.user()) return;
          auth.clear();
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (error.status === 403) {
          // As permissões mudaram depois que a tela abriu: atualiza o menu e os botões.
          auth.load().catch(() => undefined);
        }
      },
    }),
  );
};
