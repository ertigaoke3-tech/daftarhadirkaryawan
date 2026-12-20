import { Employee } from '../types';

const ROMAN_ORDER: Record<string, number> = {
  IV: 40,
  III: 30,
  II: 20,
  I: 10,
};

const LETTER_ORDER: Record<string, number> = {
  E: 5,
  D: 4,
  C: 3,
  B: 2,
  A: 1,
};

export const GOLONGAN_OPTIONS = [
  'IV/e',
  'IV/d',
  'IV/c',
  'IV/b',
  'IV/a',
  'III/d',
  'III/c',
  'III/b',
  'III/a',
  'II/d',
  'II/c',
  'II/b',
  'II/a',
  'I/d',
  'I/c',
  'I/b',
  'I/a',
  'IX',
  '-',
];

export function getGolonganScore(golongan: string): number {
  const cleaned = (golongan || '').trim().toUpperCase();
  if (!cleaned || cleaned === '-') return -1;
  if (cleaned === 'IX') return 5;
  const match = cleaned.match(/^(IV|III|II|I)\s*[/.\-\s]\s*([A-E])$/);
  if (!match) return 0;
  return (ROMAN_ORDER[match[1]] || 0) + (LETTER_ORDER[match[2]] || 0);
}

export function isKepalaSekolah(emp: Pick<Employee, 'jabatanBaris1' | 'jabatanBaris2'>): boolean {
  const j1 = (emp.jabatanBaris1 || '').toLowerCase();
  const j2 = (emp.jabatanBaris2 || '').toLowerCase();
  return j1.includes('kepala sekolah') || j2.includes('kepala sekolah');
}

/**
 * Mengurutkan daftar guru/pegawai berdasarkan golongan tertinggi (IV/e, IV/d, IV/c, dst),
 * kecuali Kepala Sekolah yang selalu berada di posisi paling atas (#1).
 */
export function sortEmployeesByGolongan(employees: Employee[]): Employee[] {
  return [...employees].sort((a, b) => {
    const aKepsek = isKepalaSekolah(a);
    const bKepsek = isKepalaSekolah(b);
    if (aKepsek && !bKepsek) return -1;
    if (!aKepsek && bKepsek) return 1;
    return getGolonganScore(b.golongan) - getGolonganScore(a.golongan);
  });
}

export function isKpFileName(fileName: string): boolean {
  const lower = (fileName || '').toLowerCase();
  return /\bkp\b|kenaikan\s*pangkat|pangkat/.test(lower);
}
