import { BreakpointObserver } from '@angular/cdk/layout';
import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

const STORAGE_KEY = 'theme';

/** Tema claro ou escuro: segue o sistema até a pessoa escolher o contrário dele. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly systemIsDark = toSignal(
    inject(BreakpointObserver)
      .observe('(prefers-color-scheme: dark)')
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );
  private readonly chosen = signal(localStorage.getItem(STORAGE_KEY));

  readonly isDark = computed(() =>
    this.chosen() ? this.chosen() === 'dark' : this.systemIsDark(),
  );

  constructor() {
    this.apply();
  }

  toggle(): void {
    const dark = !this.isDark();
    if (dark === this.systemIsDark()) {
      // Igual ao sistema: volta a acompanhá-lo.
      this.chosen.set(null);
      localStorage.removeItem(STORAGE_KEY);
    } else {
      this.chosen.set(dark ? 'dark' : 'light');
      localStorage.setItem(STORAGE_KEY, this.chosen()!);
    }
    this.apply();
  }

  private apply(): void {
    document.documentElement.style.colorScheme = this.chosen() ?? '';
  }
}
