import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/auth/auth.guard';
import { CORE_LOCALE } from '@core/locale/core.pt-br';

export const routes: Routes = [
  {
    path: 'login',
    title: CORE_LOCALE.titles.login,
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/views/login/login').then((m) => m.Login),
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
    ],
  },
  { path: '**', redirectTo: '' },
];
