import { BreakpointObserver } from '@angular/cdk/layout';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ADMINISTRATOR } from '@core/auth/auth.model';
import { AuthService } from '@core/auth/auth.service';
import { of } from 'rxjs';
import { Layout } from './layout';

describe('Layout', () => {
  async function open(...permissions: string[]): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: signal({ name: 'Ana' }),
            hasPermission: (permission: string) => permissions.includes(permission),
          },
        },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true }) } },
      ],
    });
    const fixture = TestBed.createComponent(Layout);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  const texts = (page: HTMLElement, selector: string) =>
    [...page.querySelectorAll(selector)].map((element) => element.textContent!.trim());

  it('mostra só os grupos que têm algum item permitido', async () => {
    const page = await open('products.view');

    expect(texts(page, '.group')).toEqual(['Catálogo']);
    expect(texts(page, 'mat-nav-list [matListItemTitle]')).toEqual(['Início', 'Produtos']);
  });

  it('o administrador vê o grupo de acesso', async () => {
    expect(texts(await open(ADMINISTRATOR), '.group')).toEqual(['Acesso']);
  });

  it('recolhe e reabre o menu em telas largas, sem o esconder', async () => {
    const page = await open();
    const sidenav = page.querySelector('mat-sidenav')!;
    const toggle = page.querySelector<HTMLButtonElement>('.toolbar button')!;

    toggle.click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(sidenav.classList).toContain('collapsed');
    expect(sidenav.classList).toContain('mat-drawer-opened');

    toggle.click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(sidenav.classList).not.toContain('collapsed');
  });
});
