import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { MENU } from '@core/layout/menu';
import { HOME_LOCALE } from '../../locale/home.pt-br';

@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './home.html',
})
export class Home {
  private readonly auth = inject(AuthService);

  protected readonly locale = HOME_LOCALE;
  protected readonly user = this.auth.user;
  protected readonly shortcuts = computed(() =>
    MENU.filter((item) => item.permission && this.auth.hasPermission(item.permission)),
  );
}
