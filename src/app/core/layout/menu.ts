import { ADMINISTRATOR } from '@core/auth/auth.model';
import { CORE_LOCALE } from '@core/locale/core.pt-br';

export interface MenuItem {
  label: string;
  icon: string;
  route: string;
  permission?: string;
}

export const MENU: MenuItem[] = [
  { label: CORE_LOCALE.menu.home, icon: 'home', route: '/' },
  {
    label: CORE_LOCALE.menu.categories,
    icon: 'category',
    route: '/categories',
    permission: 'categories.view',
  },
  {
    label: CORE_LOCALE.menu.products,
    icon: 'inventory_2',
    route: '/products',
    permission: 'products.view',
  },
  { label: CORE_LOCALE.menu.users, icon: 'group', route: '/users', permission: ADMINISTRATOR },
  { label: CORE_LOCALE.menu.roles, icon: 'badge', route: '/roles', permission: ADMINISTRATOR },
];
