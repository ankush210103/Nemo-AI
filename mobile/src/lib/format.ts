export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP';

const SYMBOL: Record<Currency, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

let activeCurrency: Currency = 'INR';

/** Set once the profile loads so every formatter uses the user's currency. */
export function setCurrency(c: string | undefined) {
  if (c && c in SYMBOL) activeCurrency = c as Currency;
}

export const currencySymbol = () => SYMBOL[activeCurrency];

/** ₹1,23,456 for INR (Indian grouping), $123,456 otherwise. Rounded to whole units. */
export function money(n: number | null | undefined, opts: { sign?: boolean; decimals?: boolean } = {}) {
  const value = Number(n ?? 0);
  const abs = Math.abs(value);
  const locale = activeCurrency === 'INR' ? 'en-IN' : 'en-US';
  const digits = opts.decimals && abs % 1 !== 0 ? 2 : 0;
  const body = abs.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = value < 0 ? '−' : opts.sign && value > 0 ? '+' : '';
  return `${sign}${SYMBOL[activeCurrency]}${body}`;
}

/** Short form for tight spaces: ₹1.2L, ₹85k, $1.2M. */
export function moneyShort(n: number) {
  const abs = Math.abs(n);
  const s = SYMBOL[activeCurrency];
  const sign = n < 0 ? '−' : '';
  if (activeCurrency === 'INR') {
    if (abs >= 1e7) return `${sign}${s}${trim(abs / 1e7)}Cr`;
    if (abs >= 1e5) return `${sign}${s}${trim(abs / 1e5)}L`;
  } else if (abs >= 1e6) return `${sign}${s}${trim(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}${s}${trim(abs / 1e3)}k`;
  return `${sign}${s}${Math.round(abs)}`;
}

const trim = (n: number) => (n >= 10 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, ''));

export function parseAmount(text: string): number {
  const n = Number(String(text).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function shortDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function longDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function relativeDay(d: string | Date) {
  const date = new Date(d);
  const today = new Date();
  const diff = Math.floor((startOfDay(today).getTime() - startOfDay(date).getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7 && diff > 0) return date.toLocaleDateString('en-GB', { weekday: 'long' });
  return shortDate(date);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function timeAgo(d: string | Date) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return relativeDay(d);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const monthName = (d = new Date()) => d.toLocaleDateString('en-GB', { month: 'long' });

export const pct = (n: number) => `${Math.round(n * 100)}%`;
