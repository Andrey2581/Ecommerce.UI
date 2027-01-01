// A ordem importa: o Edge e o Opera também se dizem Chrome, e o Chrome também se diz Safari.
const BROWSERS: [RegExp, string][] = [
  [/Edg/, 'Edge'],
  [/OPR/, 'Opera'],
  [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'],
  [/Safari/, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [
  [/Windows/, 'Windows'],
  [/Android/, 'Android'],
  [/iPhone|iPad/, 'iOS'],
  [/Mac OS/, 'macOS'],
  [/Linux/, 'Linux'],
];

/** Resume o User-Agent, como "Chrome · Windows"; se não o reconhecer, devolve o texto original. */
export function describeBrowser(userAgent: string | null): string {
  if (!userAgent) return '—';

  const find = (options: [RegExp, string][]) =>
    options.find(([pattern]) => pattern.test(userAgent))?.[1];
  return [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(' · ') || userAgent;
}
