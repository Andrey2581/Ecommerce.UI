import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/auth/auth.guard';
import { ADMINISTRATOR } from '@core/auth/auth.model';
import { CORE_LOCALE } from '@core/locale/core.pt-br';

export const routes: Routes = [
  {
    path: 'login',
    title: CORE_LOCALE.titles.login,
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/views/login/login').then((m) => m.Login),
  },
  {
    path: 'privacy',
    title: CORE_LOCALE.titles.privacy,
    loadComponent: () => import('./features/privacy/views/privacy/privacy').then((m) => m.Privacy),
  },
  {
    path: '',
    canActivateChild: [authGuard],
    loadComponent: () => import('./core/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: CORE_LOCALE.titles.home,
        loadComponent: () => import('./features/home/views/home/home').then((m) => m.Home),
      },
      {
        path: 'categories',
        title: CORE_LOCALE.titles.categories,
        data: { permission: 'categories.view' },
        loadComponent: () =>
          import('./features/categories/views/category-list/category-list').then(
            (m) => m.CategoryList,
          ),
      },
      {
        path: 'products',
        title: CORE_LOCALE.titles.products,
        data: { permission: 'products.view' },
        loadComponent: () =>
          import('./features/products/views/product-list/product-list').then((m) => m.ProductList),
      },
      {
        path: 'products/:id/stock',
        title: CORE_LOCALE.titles.stock,
        data: { permission: 'stock.view' },
        loadComponent: () => import('./features/products/views/stock/stock').then((m) => m.Stock),
      },
      {
        path: 'users',
        title: CORE_LOCALE.titles.users,
        data: { permission: ADMINISTRATOR },
        loadComponent: () =>
          import('./features/users/views/user-list/user-list').then((m) => m.UserList),
      },
      {
        path: 'roles',
        title: CORE_LOCALE.titles.roles,
        data: { permission: ADMINISTRATOR },
        loadComponent: () =>
          import('./features/roles/views/role-list/role-list').then((m) => m.RoleList),
      },
      {
        path: 'access-logs',
        title: CORE_LOCALE.titles.accessLogs,
        data: { permission: ADMINISTRATOR },
        loadComponent: () =>
          import('./features/access-logs/views/access-log-list/access-log-list').then(
            (m) => m.AccessLogList,
          ),
      },
      {
        path: 'password',
        title: CORE_LOCALE.titles.password,
        loadComponent: () =>
          import('./features/password/views/change-password/change-password').then(
            (m) => m.ChangePassword,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
