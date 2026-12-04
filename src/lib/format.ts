import clsx, { type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatPoints(value: number): string {
  return `${formatNumber(value)} ${Math.abs(value) === 1 ? 'pt' : 'pts'}`;
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(value),
  );
}

export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function timeAgo(value: string | Date): string {
  const date = new Date(value).getTime();
  const seconds = Math.round((Date.now() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name: string | null | undefined): string {
  if (!name) return 'K';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'K';
}

export function currencySymbol(currency = 'SAR'): string {
  if (currency === 'SAR') return '﷼';
  if (currency === 'USD') return '$';
  if (currency === 'EUR') return '€';
  return currency;
}

export const transactionMeta: Record<
  'EARN' | 'REDEEM' | 'ADJUST',
  { label: string; tone: 'green' | 'gold' | 'ink' }
> = {
  EARN: { label: 'Earned', tone: 'green' },
  REDEEM: { label: 'Redeemed', tone: 'gold' },
  ADJUST: { label: 'Adjusted', tone: 'ink' },
};
