import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Exige login e, se a rota declarar `data.permission`, também a permissão. */
export const authGuard: CanActivateChildFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.user()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const permission = route.data['permission'];
  return !permission || auth.hasPermission(permission) || router.createUrlTree(['/']);
};

export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).user() || inject(Router).createUrlTree(['/']);
