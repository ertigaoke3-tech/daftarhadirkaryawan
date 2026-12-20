import { Holiday, PeriodKey } from '../types';

export const BULAN_INDONESIA = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
] as const;

export const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getMonthName(month: number): string {
  return BULAN_INDONESIA[month - 1] ?? 'JANUARI';
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function getDayOfWeek(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day).getDay(); // 0=Sun, 6=Sat
}

export function isWeekend(year: number, month: number, day: number): boolean {
  const dow = getDayOfWeek(year, month, day);
  return dow === 0 || dow === 6;
}

export function getHolidayReason(
  year: number,
  month: number,
  day: number,
  holidays: Holiday[],
): string | null {
  const iso = formatIsoDate(year, month, day);
  const custom = holidays.find((h) => h.date === iso);
  if (custom) {
    return custom.description || 'Hari Libur';
  }
  const dow = getDayOfWeek(year, month, day);
  if (dow === 0) return 'Minggu';
  if (dow === 6) return 'Sabtu';
  return null;
}

export function getPeriodDays(year: number, month: number, period: PeriodKey): number[] {
  const lastDay = getDaysInMonth(year, month);
  if (period === '1-11') {
    return Array.from({ length: 11 }, (_, i) => i + 1);
  }
  if (period === '12-22') {
    return Array.from({ length: 11 }, (_, i) => i + 12);
  }
  const count = Math.max(0, lastDay - 22);
  return Array.from({ length: count }, (_, i) => i + 23);
}

export function getPeriodEndDate(year: number, month: number, period: PeriodKey): number {
  if (period === '1-11') return 11;
  if (period === '12-22') return 22;
  return getDaysInMonth(year, month);
}

export function getPeriodLabel(year: number, month: number, period: PeriodKey): string {
  if (period === '1-11') return 'Tanggal 1 – 11';
  if (period === '12-22') return 'Tanggal 12 – 22';
  const lastDay = getDaysInMonth(year, month);
  return `Tanggal 23 – ${lastDay}`;
}
