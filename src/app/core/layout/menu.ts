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
];
