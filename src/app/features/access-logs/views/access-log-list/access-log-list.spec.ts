import { registerLocaleData } from '@angular/common';
import { HttpRequest, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describeBrowser } from '../../utils/describe-browser';
import { AccessLogList } from './access-log-list';

registerLocaleData(localePt);

describe('Acessos', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  const logs = (request: HttpRequest<unknown>) => request.url === '/api/access-logs';

  it('mostra o evento e quem foi, mesmo quando o e-mail não tem conta', async () => {
    const fixture = TestBed.createComponent(AccessLogList);
    const common = { ipAddress: '10.0.0.1', userAgent: null, createdAt: '2027-01-01T12:00:00Z' };
    backend.expectOne(logs).flush({
      items: [
        { ...common, id: 2, event: 'Blocked', userName: 'Ana', userEmail: 'ana@a.com' },
        { ...common, id: 1, event: 'Failed', userName: null, userEmail: null },
      ],
      totalCount: 2,
    });
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const column = (name: string) =>
      [...page.querySelectorAll(`td.mat-column-${name}`)].map((cell) => cell.textContent!.trim());
    expect(column('event')).toEqual(['Bloqueado', 'Falhou']);
    expect(column('user')).toEqual(['Ana', 'E-mail sem conta']);
    expect(page.querySelectorAll('.status.alert')).toHaveLength(1);
  });

  it('envia o período com o último dia inteiro, no fuso de quem usa', () => {
    vi.useFakeTimers();
    const list = TestBed.createComponent(AccessLogList).componentInstance as any;
    backend.expectOne(logs).flush({ items: [], totalCount: 0 });

    list.filters.patchValue({ event: 'Failed', from: '2026-12-30', to: '2026-12-31' });
    vi.advanceTimersByTime(300);

    const { params } = backend.expectOne(logs).request;
    expect(params.get('event')).toBe('Failed');
    expect(params.get('from')).toBe(new Date(2026, 11, 30).toISOString());
    expect(params.get('to')).toBe(new Date(2027, 0, 1).toISOString());
    expect(params.has('search')).toBe(false);
  });

  it('ignora uma data impossível em vez de parar de funcionar', () => {
    vi.useFakeTimers();
    const list = TestBed.createComponent(AccessLogList).componentInstance as any;
    backend.expectOne(logs).flush({ items: [], totalCount: 0 });

    list.filters.patchValue({ from: '120261-01-01' });
    vi.advanceTimersByTime(300);

    expect(backend.expectOne(logs).request.params.has('from')).toBe(false);
  });

  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0 Safari/537.36 Edg/150.0',
      'Edge · Windows',
    ],
    [
      'Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/150.0 Mobile Safari/537.36',
      'Chrome · Android',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) Version/20.0 Mobile Safari/604.1',
      'Safari · iOS',
    ],
    ['curl/8.0', 'curl/8.0'],
    [null, '—'],
  ])('resume o navegador %s', (userAgent, expected) => {
    expect(describeBrowser(userAgent)).toBe(expected);
  });
});
