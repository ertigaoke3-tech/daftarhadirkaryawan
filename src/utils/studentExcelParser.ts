import ExcelJS from 'exceljs';
import { YearlyStudent } from '../types';

const BULAN_INDO_TITLE = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalLahirIndo(raw: string): string {
  const s = (raw || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const monthName = BULAN_INDO_TITLE[monthIdx];
    if (monthName && day >= 1 && day <= 31) {
      return `${day} ${monthName} ${year}`;
    }
  }
  return s;
}

export interface DetectedStudentRow {
  id: string;
  nama: string;
  nisn: string;
  nomorInduk: string;
  ttl: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: string;
  agama: string;
  kelas: string;
  namaOrangTua: string;
  namaAyah: string;
  pekerjaanAyah: string;
  namaIbu: string;
  pekerjaanIbu: string;
  alamat: string;
  sekolahAsal: string;
  noKip: string;
  nominal: string;
  noRekening: string;
  virtualAccount: string;
  nomorPeserta: string;
  tahunLulus: string;
  rawColumns: Record<string, string>;
}

export interface DetectedExcelResult {
  sheetName: string;
  headers: string[];
  students: DetectedStudentRow[];
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val).trim();
  if (val instanceof Date) {
    return val.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  }
  if (typeof val === 'object') {
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join('').trim();
    }
    if ('text' in val && typeof val.text === 'string') return val.text.trim();
    if ('result' in val && val.result !== undefined) return cellToString(val.result);
  }
  return String(val).trim();
}

function findColIndex(headers: string[], patterns: RegExp[]): number {
  for (const pat of patterns) {
    const idx = headers.findIndex((h) => pat.test(h));
    if (idx !== -1) return idx;
  }
  return -1;
}

export async function parseStudentExcelFile(file: File): Promise<DetectedExcelResult> {
  const buffer = await file.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const ws = wb.worksheets[0];
  if (!ws) {
    throw new Error('File Excel tidak memiliki sheet yang terbaca.');
  }

  // Auto-detect header row (first row with >= 2 non-empty cells that looks like headers)
  let headerRowIdx = 1;
  let bestScore = -1;
  const maxScan = Math.min(ws.rowCount, 15);
  for (let r = 1; r <= maxScan; r++) {
    const row = ws.getRow(r);
    const texts: string[] = [];
    row.eachCell({ includeEmpty: false }, (cell) => {
      const s = cellToString(cell.value).toLowerCase();
      if (s) texts.push(s);
    });
    const score = texts.reduce((acc, t) => {
      if (/nama|nisn|nis|kelas|ttl|lahir|alamat|orang\s*tua|wali|kelamin|jk|agama/.test(t)) {
        return acc + 2;
      }
      return acc + 0.2;
    }, 0);
    if (score > bestScore && texts.length >= 2) {
      bestScore = score;
      headerRowIdx = r;
    }
  }

  const headerRow = ws.getRow(headerRowIdx);
  const parentRow = headerRowIdx > 1 ? ws.getRow(headerRowIdx - 1) : null;
  const maxCol = Math.max(ws.columnCount, headerRow.cellCount);
  const headers: string[] = [];
  let lastParent = '';
  for (let c = 1; c <= maxCol; c++) {
    const child = cellToString(headerRow.getCell(c).value);
    if (parentRow) {
      const parentCell = cellToString(parentRow.getCell(c).value);
      if (parentCell) lastParent = parentCell;
      const combined =
        lastParent && child && !child.toLowerCase().includes(lastParent.toLowerCase())
          ? `${lastParent} ${child}`
          : child || lastParent;
      headers.push(combined);
    } else {
      headers.push(child);
    }
  }
  const lowerHeaders = headers.map((h) => h.toLowerCase());

  const colNama = findColIndex(lowerHeaders, [/^nama(\s+lengkap|\s+siswa)?$/, /\bnama\b(?!.*(ayah|ibu|wali|sekolah))/]);
  const colNisn = findColIndex(lowerHeaders, [/nisn/, /nomor\s*induk\s*sekolah\s*nasional/]);
  const colNis = findColIndex(lowerHeaders, [/^nipd$/, /\bnipd\b/, /^nis$/, /nomor\s*induk(?!.*nasional)/]);
  const colTtl = findColIndex(lowerHeaders, [/\bttl\b/, /tempat.*t(ang)?g(a)?l.*lahir/, /tempat.*tgl.*lahir/]);
  const colTempat = findColIndex(lowerHeaders, [/tempat\s*lahir/, /tmpt\s*lahir/, /^tempat$/]);
  const colTglLahir = findColIndex(lowerHeaders, [/t(ang)?g(a)?l\s*lahir/, /tgl\.?\s*lahir/]);
  const colJk = findColIndex(lowerHeaders, [/jenis\s*kelamin/, /^jk$/, /^l\/p$/, /kelamin/]);
  const colAgama = findColIndex(lowerHeaders, [/agama/]);
  const colKelas = findColIndex(lowerHeaders, [/kelas/, /rombel/]);
  const colAyah = findColIndex(lowerHeaders, [/data\s*ayah.*nama/, /nama\s*ayah/, /^ayah$/]);
  const colPekerjaanAyah = findColIndex(lowerHeaders, [/data\s*ayah.*pekerjaan/, /pekerjaan\s*ayah/]);
  const colIbu = findColIndex(lowerHeaders, [/data\s*ibu.*nama/, /nama\s*ibu/, /^ibu$/]);
  const colPekerjaanIbu = findColIndex(lowerHeaders, [/data\s*ibu.*pekerjaan/, /pekerjaan\s*ibu/]);
  const colOrtu = findColIndex(lowerHeaders, [/orang\s*tua/, /ortu/, /wali/]);
  const colAlamat = findColIndex(lowerHeaders, [/^alamat(\s+lengkap|\s+jalan)?$/, /alamat/]);
  const colRt = findColIndex(lowerHeaders, [/^rt$/, /\brt\b/]);
  const colRw = findColIndex(lowerHeaders, [/^rw$/, /\brw\b/]);
  const colNoRumah = findColIndex(lowerHeaders, [/no(mor)?\.?\s*rumah/, /^dusun$/]);
  const colKecamatan = findColIndex(lowerHeaders, [/kecamatan/, /\bkec\.?\b/]);
  const colSekolahAsal = findColIndex(lowerHeaders, [/sekolah\s*asal/, /asal\s*sekolah/]);
  const colKip = findColIndex(lowerHeaders, [/kip/]);
  const colNominal = findColIndex(lowerHeaders, [/nominal/, /jumlah\s*dana/, /besaran/]);
  const colRekening = findColIndex(lowerHeaders, [/rekening/, /no\.?\s*rek/]);
  const colVa = findColIndex(lowerHeaders, [/virtual\s*account/, /pip\s*id/, /va\b/]);
  const colPeserta = findColIndex(lowerHeaders, [/peserta/]);
  const colLulus = findColIndex(lowerHeaders, [/lulus/]);

  const students: DetectedStudentRow[] = [];
  for (let r = headerRowIdx + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const getVal = (idx: number) => (idx >= 0 ? cellToString(row.getCell(idx + 1).value) : '');

    let nonEmptyCount = 0;
    headers.forEach((_h, idx) => {
      const v = cellToString(row.getCell(idx + 1).value);
      if (v) nonEmptyCount++;
    });
    if (nonEmptyCount === 0) continue;

    const namaRaw = getVal(colNama) || cellToString(row.getCell(2).value) || cellToString(row.getCell(1).value);
    const nama = namaRaw.toUpperCase();
    if (!nama || /^\d+$/.test(nama)) continue;

    let tempatLahir = getVal(colTempat);
    let tanggalLahir = formatTanggalLahirIndo(getVal(colTglLahir));
    let ttl = getVal(colTtl);
    if (!ttl && (tempatLahir || tanggalLahir)) {
      ttl = [tempatLahir, tanggalLahir].filter(Boolean).join(', ');
    } else if (ttl && (!tempatLahir || !tanggalLahir)) {
      const parts = ttl.split(',').map((p) => p.trim());
      if (!tempatLahir && parts[0]) tempatLahir = parts[0];
      if (!tanggalLahir && parts.length > 1) {
        tanggalLahir = formatTanggalLahirIndo(parts.slice(1).join(', '));
      }
      ttl = [tempatLahir, tanggalLahir].filter(Boolean).join(', ');
    }

    const alamatBase = getVal(colAlamat);
    const rt = getVal(colRt);
    const rw = getVal(colRw);
    const noRumah = getVal(colNoRumah);
    const kecamatan = getVal(colKecamatan);
    const alamatParts = [alamatBase];
    if (rt || rw) {
      const rtrw = [rt ? `RT ${rt}` : '', rw ? `RW ${rw}` : ''].filter(Boolean).join('/');
      if (rtrw && !/\bRT\b/i.test(alamatBase)) alamatParts.push(rtrw);
    }
    if (noRumah && !alamatBase.toLowerCase().includes(noRumah.toLowerCase())) {
      alamatParts.push(`No. ${noRumah}`);
    }
    if (kecamatan && !alamatBase.toLowerCase().includes(kecamatan.toLowerCase())) {
      alamatParts.push(/^kec\.?\s/i.test(kecamatan) ? kecamatan : `Kec. ${kecamatan}`);
    }
    const alamatLengkap = alamatParts.filter(Boolean).join(', ');

    const ayah = getVal(colAyah).toUpperCase();
    const pekerjaanAyah = getVal(colPekerjaanAyah);
    const ibu = getVal(colIbu).toUpperCase();
    const pekerjaanIbu = getVal(colPekerjaanIbu);
    const namaOrangTua =
      ayah || ibu
        ? [ayah ? `AYAH: ${ayah}` : '', ibu ? `IBU: ${ibu}` : ''].filter(Boolean).join(' / ')
        : getVal(colOrtu).toUpperCase();

    students.push({
      id: `xl-${r}-${Date.now()}`,
      nama,
      nisn: getVal(colNisn),
      nomorInduk: getVal(colNis),
      ttl,
      tempatLahir,
      tanggalLahir,
      jenisKelamin: getVal(colJk),
      agama: getVal(colAgama),
      kelas: getVal(colKelas),
      namaOrangTua,
      namaAyah: ayah,
      pekerjaanAyah,
      namaIbu: ibu,
      pekerjaanIbu,
      alamat: alamatLengkap,
      sekolahAsal: getVal(colSekolahAsal),
      noKip: getVal(colKip),
      nominal: getVal(colNominal),
      noRekening: getVal(colRekening),
      virtualAccount: getVal(colVa),
      nomorPeserta: getVal(colPeserta),
      tahunLulus: getVal(colLulus),
      rawColumns: {},
    });
  }

  return {
    sheetName: ws.name,
    headers: headers.filter(Boolean),
    students,
  };
}

export async function parseYearlyClassRosterExcel(file: File): Promise<YearlyStudent[]> {
  const buffer = await file.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('File Excel tidak memiliki sheet yang terbaca.');

  const results: YearlyStudent[] = [];
  const maxCol = Math.min(ws.columnCount || 300, 300);

  // 1. Try multi-block class roster format (DAFTAR NAMA SISWA KELAS 7/8/9.xlsx)
  for (let c = 1; c <= maxCol; c++) {
    const colHeader = cellToString(ws.getRow(6).getCell(c).value);
    const nisHeader = cellToString(ws.getRow(6).getCell(c + 1).value);
    if (/^NO$/i.test(colHeader) && /^NIS$/i.test(nisHeader)) {
      const kelasVal = cellToString(ws.getRow(2).getCell(c).value);
      const kelasName = kelasVal.replace(/^KELAS\s+/i, '').trim() || 'Umum';
      const tingkatMatch = kelasName.match(/^(\d+)/);
      const tingkat = tingkatMatch ? `Kelas ${tingkatMatch[1]}` : 'Kelas 7';
      const waliRaw = cellToString(ws.getRow(5).getCell(c).value);
      const waliKelas = waliRaw.replace(/^WALI\s*KELAS\s*:\s*/i, '').trim();

      for (let r = 8; r <= ws.rowCount; r++) {
        const noVal = cellToString(ws.getRow(r).getCell(c).value);
        const nis = cellToString(ws.getRow(r).getCell(c + 1).value);
        const nama = cellToString(ws.getRow(r).getCell(c + 2).value).toUpperCase();
        const lp = cellToString(ws.getRow(r).getCell(c + 3).value).toUpperCase();
        if (/^\d+$/.test(noVal) && nama && (lp === 'L' || lp === 'P')) {
          results.push({
            id: `ys-${Date.now()}-${kelasName}-${r}`,
            tingkat,
            kelas: kelasName,
            waliKelas,
            nis,
            nama,
            lp,
          });
        }
      }
      c += 4;
    }
  }

  if (results.length > 0) return results;

  // 2. Fallback: standard single-table format
  const fallback = await parseStudentExcelFile(file);
  return fallback.students.map((s, idx) => {
    const m = (s.kelas || '').match(/^(\d+)/);
    return {
      id: `ys-${Date.now()}-${idx}`,
      tingkat: m ? `Kelas ${m[1]}` : 'Kelas 7',
      kelas: s.kelas || '-',
      waliKelas: '',
      nis: s.nomorInduk || s.nisn || '',
      nama: s.nama,
      lp: (s.jenisKelamin || '').toUpperCase().startsWith('P') ? 'P' : 'L',
    };
  });
}
