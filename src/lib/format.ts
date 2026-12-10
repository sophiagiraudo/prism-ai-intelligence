import { getLang, locale } from './i18n';

export function money(n: number, opts: { compact?: boolean } = {}): string {
  if (!Number.isFinite(n)) return '—';
  if (opts.compact && n >= 10_000) return '$' + Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const digits = n === 0 ? 2 : n < 0.01 ? 4 : n < 1 ? 3 : 2;
  return '$' + n.toLocaleString(locale(), { minimumFractionDigits: Math.min(2, digits), maximumFractionDigits: digits });
}

export function tokens(n: number | null): string {
  if (n === null) return '—';
  const f = (v: number, d: number) => (+v.toFixed(d)).toLocaleString(locale());
  if (n >= 1_000_000) return `${f(n / 1_000_000, 2)}M`;
  if (n >= 1_000) return `${f(n / 1_000, 1)}K`;
  return String(n);
}

export const num = (n: number, d = 0) => n.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
};

export function shortDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const months = MONTHS[getLang()];
  return d ? `${d} ${months[m - 1]} ${y}` : `${months[m - 1]} ${y}`;
}
