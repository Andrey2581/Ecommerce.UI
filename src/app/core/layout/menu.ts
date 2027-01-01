import { ADMINISTRATOR } from '@core/auth/auth.model';
import { CORE_LOCALE } from '@core/locale/core.pt-br';

export interface MenuItem {
  label: string;
  icon: string;
  route: string;
  permission?: string;
}

export interface MenuGroup {
  label?: string;
  items: MenuItem[];
}

const { menu } = CORE_LOCALE;

export const MENU: MenuGroup[] = [
  { items: [{ label: menu.home, icon: 'home', route: '/' }] },
  {
    label: menu.catalog,
    items: [
      {
        label: menu.products,
        icon: 'inventory_2',
        route: '/products',
        permission: 'products.view',
      },
      {
        label: menu.categories,
        icon: 'category',
        route: '/categories',
        permission: 'categories.view',
      },
    ],
  },
  {
    label: menu.access,
    items: [
      { label: menu.users, icon: 'group', route: '/users', permission: ADMINISTRATOR },
      { label: menu.roles, icon: 'badge', route: '/roles', permission: ADMINISTRATOR },
      {
        label: menu.accessLogs,
        icon: 'history',
        route: '/access-logs',
        permission: ADMINISTRATOR,
      },
    ],
  },
];
