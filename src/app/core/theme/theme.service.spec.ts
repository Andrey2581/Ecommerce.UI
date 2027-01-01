import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { ThemeService } from './theme.service';

describe('Tema', () => {
  const system = new BehaviorSubject({ matches: false });
  const applied = () => document.documentElement.style.colorScheme;

  beforeEach(() => {
    localStorage.clear();
    system.next({ matches: false });
    TestBed.configureTestingModule({
      providers: [{ provide: BreakpointObserver, useValue: { observe: () => system } }],
    });
  });

  afterEach(() => localStorage.clear());

  it('segue o sistema enquanto ninguém escolhe', () => {
    const theme = TestBed.inject(ThemeService);
    expect([theme.isDark(), applied()]).toEqual([false, '']);

    system.next({ matches: true });
    expect([theme.isDark(), applied()]).toEqual([true, '']);
  });

  it('guarda a escolha contrária ao sistema e volta a segui-lo ao desfazer', () => {
    const theme = TestBed.inject(ThemeService);

    theme.toggle();
    expect([theme.isDark(), applied(), localStorage.getItem('theme')]).toEqual([
      true,
      'dark',
      'dark',
    ]);

    theme.toggle();
    expect([theme.isDark(), applied(), localStorage.getItem('theme')]).toEqual([false, '', null]);
  });

  it('abre com o tema escolhido antes', () => {
    localStorage.setItem('theme', 'dark');

    expect(TestBed.inject(ThemeService).isDark()).toBe(true);
    expect(applied()).toBe('dark');
  });
});
