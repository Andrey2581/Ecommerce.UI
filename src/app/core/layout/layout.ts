import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { CORE_LOCALE } from '@core/locale/core.pt-br';
import { ThemeService } from '@core/theme/theme.service';
import { environment } from '@env/environment';
import { apiErrorMessage } from '@shared/utils/api-error';
import { map } from 'rxjs';
import { MENU } from './menu';

@Component({
  selector: 'app-layout',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatSidenavModule,
    MatToolbarModule,
    MatTooltipModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly theme = inject(ThemeService);
  protected readonly locale = CORE_LOCALE;
  protected readonly environmentLabel = environment.label;
  protected readonly user = this.auth.user;
  protected readonly menu = computed(() =>
    MENU.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.permission || this.auth.hasPermission(item.permission),
      ),
    })).filter((group) => group.items.length),
  );

  // Mesmo limite do tamanho "m" da grid.
  protected readonly isWide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 960px)')
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );
  // Em telas largas o menu recolhe para só os ícones; nas estreitas ele abre por cima e fecha.
  protected readonly collapsed = signal(false);
  protected readonly isCollapsed = computed(() => this.isWide() && this.collapsed());

  protected async logout(): Promise<void> {
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/login');
    } catch (error) {
      this.snackBar.open(apiErrorMessage(error), undefined, { duration: 5000 });
    }
  }
}
