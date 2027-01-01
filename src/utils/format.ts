import { Transaction } from '../types/finance';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = inrFormatter.format(abs);
  if (amount < 0) return `-${formatted}`;
  if (showSign && amount > 0) return `+${formatted}`;
  return formatted;
}

export function formatINRPrecise(amount: number): string {
  return inrDecimalFormatter.format(amount);
}

export function formatINRCompact(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatPct(value: number, showSign = false): string {
  const rounded = Math.round(value * 10) / 10;
  const str = Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
  if (showSign && rounded > 0) return `+${str}`;
  return str;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const [, month, day] = parts;
  return `${day} ${SHORT_MONTHS[(month - 1) % 12]}`;
}

export function formatDateFull(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day} ${SHORT_MONTHS[(month - 1) % 12]} ${year}`;
}

export function formatMonthLabel(monthKey: string, long = false): string {
  const parts = monthKey.split('-').map(Number);
  if (parts.length !== 2) return monthKey;
  const [year, month] = parts;
  const names = long ? LONG_MONTHS : SHORT_MONTHS;
  return `${names[(month - 1) % 12]} ${year}`;
}

export function formatMonthShort(monthKey: string): string {
  const parts = monthKey.split('-').map(Number);
  if (parts.length !== 2) return monthKey;
  return SHORT_MONTHS[(parts[1] - 1) % 12];
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function addMonthsToKey(monthKey: string, offset: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + offset, 1);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function monthsBetween(fromMonthKey: string, toMonthKey: string): number {
  const [fy, fm] = fromMonthKey.split('-').map(Number);
  const [ty, tm] = toMonthKey.split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function exportTransactionsCSV(transactions: Transaction[], filename = 'finpilot-transactions.csv'): void {
  const headers = ['Date', 'Merchant', 'Description', 'Type', 'Category', 'Payment Method', 'Amount (INR)', 'Note'];
  const escape = (val: string | number | undefined) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = transactions.map((t) => [
    t.date,
    t.merchant,
    t.description,
    t.type,
    t.category,
    t.paymentMethod,
    t.type === 'expense' ? -t.amount : t.amount,
    t.note ?? '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
