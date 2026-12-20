import ExcelJS from 'exceljs';
import { AppState, CategoryGroup, EventAttendanceConfig, PeriodKey } from '../types';
import {
  getDaysInMonth,
  getHolidayReason,
  getMonthName,
  getPeriodDays,
  getPeriodEndDate,
} from './dateUtils';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

const GRAY_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF9CA3AF' },
};

function colLetter(colNumber: number): string {
  let n = colNumber;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function buildPeriodSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  category: CategoryGroup,
  state: AppState,
  period: PeriodKey,
) {
  const { settings, holidays, attendance, recap } = state;
  const { month, year } = settings;
  const monthName = getMonthName(month);
  const days = getPeriodDays(year, month, period);
  const isLastPeriod = period === '23-end';

  // Columns:
  // 1: NO., 2: NAMA/NIP, 3: GOL, 4: JABATAN, 5: WAKTU
  // 6..(5 + days.length*2): Jam, Ttd per day
  // If isLastPeriod: +4 columns (S, I, A, DL)
  const dateStartCol = 6;
  const dateEndCol = dateStartCol + days.length * 2 - 1;
  const totalCols = isLastPeriod ? dateEndCol + 4 : dateEndCol;
  const lastColLetter = colLetter(totalCols);

  const ws = wb.addWorksheet(sheetName, {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  // Column widths
  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 6;
  ws.getColumn(4).width = 22;
  ws.getColumn(5).width = 7;
  for (let c = dateStartCol; c <= dateEndCol; c++) {
    ws.getColumn(c).width = 5.5;
  }
  if (isLastPeriod) {
    for (let c = dateEndCol + 1; c <= totalCols; c++) {
      ws.getColumn(c).width = 4.5;
    }
  }

  // Row 1: Title
  ws.mergeCells(`A1:${lastColLetter}1`);
  const r1 = ws.getCell('A1');
  r1.value = `${category.titlePrefix} ${settings.schoolName}`;
  r1.font = { name: 'Times New Roman', size: 14, bold: true };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 24;

  // Row 2: Month & Year
  ws.mergeCells(`A2:${lastColLetter}2`);
  const r2 = ws.getCell('A2');
  r2.value = `BULAN ${monthName} ${year}`;
  r2.font = { name: 'Times New Roman', size: 12, bold: true };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 20;

  ws.getRow(3).height = 8;

  // Header rows 4, 5, 6
  ws.mergeCells('A4:A5');
  ws.getCell('A4').value = 'NO.';
  ws.getCell('B4').value = 'NAMA';
  ws.getCell('B5').value = 'NIP.';
  ws.mergeCells('C4:C5');
  ws.getCell('C4').value = 'GOL';
  ws.mergeCells('D4:D5');
  ws.getCell('D4').value = 'JABATAN';
  ws.mergeCells('E4:E5');
  ws.getCell('E4').value = 'WAKTU';

  ws.mergeCells(`${colLetter(dateStartCol)}4:${colLetter(dateEndCol)}4`);
  ws.getCell(`${colLetter(dateStartCol)}4`).value = 'TANGGAL';

  if (isLastPeriod) {
    ws.mergeCells(`${colLetter(dateEndCol + 1)}4:${lastColLetter}4`);
    ws.getCell(`${colLetter(dateEndCol + 1)}4`).value = 'REKAPITULASI';
    const recapLabels = ['S', 'I', 'A', 'DL'];
    recapLabels.forEach((lbl, idx) => {
      const col = dateEndCol + 1 + idx;
      ws.mergeCells(`${colLetter(col)}5:${colLetter(col)}6`);
      ws.getCell(5, col).value = lbl;
    });
  }

  // Day headers (row 5 & 6)
  const holidayCols = new Set<number>();
  days.forEach((day, idx) => {
    const c1 = dateStartCol + idx * 2;
    const c2 = c1 + 1;
    ws.mergeCells(`${colLetter(c1)}5:${colLetter(c2)}5`);
    ws.getCell(5, c1).value = day;
    ws.getCell(6, c1).value = 'Jam';
    ws.getCell(6, c2).value = 'Ttd';

    const reason = getHolidayReason(year, month, day, holidays);
    if (reason) {
      holidayCols.add(c1);
      holidayCols.add(c2);
    }
  });

  // Style header rows 4-6
  for (let r = 4; r <= 6; r++) {
    ws.getRow(r).height = 18;
    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: 'Times New Roman', size: 10, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BORDER;
      if (r >= 5 && holidayCols.has(c)) {
        cell.fill = GRAY_FILL;
      }
    }
  }

  // Employee rows starting at row 7
  let currentRow = 7;
  category.employees.forEach((emp, idx) => {
    const rTop = currentRow;
    const rBot = currentRow + 1;

    ws.mergeCells(`A${rTop}:A${rBot}`);
    ws.getCell(rTop, 1).value = idx + 1;
    ws.getCell(rTop, 1).alignment = { horizontal: 'center', vertical: 'middle' };

    ws.getCell(rTop, 2).value = emp.nama;
    ws.getCell(rTop, 2).font = { name: 'Times New Roman', size: 10, bold: false };
    ws.getCell(rBot, 2).value = emp.nip;
    ws.getCell(rBot, 2).font = { name: 'Times New Roman', size: 9, bold: false };

    ws.getCell(rTop, 3).value = emp.golongan || '-';
    ws.getCell(rTop, 3).alignment = { horizontal: 'center', vertical: 'middle' };

    ws.getCell(rTop, 4).value = emp.jabatanBaris1;
    ws.getCell(rBot, 4).value = emp.jabatanBaris2 || '';

    ws.getCell(rTop, 5).value = 'Pagi';
    ws.getCell(rTop, 5).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(rBot, 5).value = 'Siang';
    ws.getCell(rBot, 5).alignment = { horizontal: 'center', vertical: 'middle' };

    days.forEach((day, dIdx) => {
      const c1 = dateStartCol + dIdx * 2;
      const c2 = c1 + 1;
      const key = `${category.id}::${emp.id}::${year}-${month}::${day}`;
      const entry = attendance[key];
      if (entry) {
        ws.getCell(rTop, c1).value = entry.pagiJam || '';
        ws.getCell(rTop, c2).value = entry.pagiTtd || '';
        ws.getCell(rBot, c1).value = entry.siangJam || '';
        ws.getCell(rBot, c2).value = entry.siangTtd || '';
      }
    });

    if (isLastPeriod) {
      const recapKey = `${category.id}::${emp.id}::${year}-${month}`;
      const rEntry = recap[recapKey] || {};
      const vals = [rEntry.s || '', rEntry.i || '', rEntry.a || '', rEntry.dl || ''];
      vals.forEach((v, vIdx) => {
        const col = dateEndCol + 1 + vIdx;
        ws.mergeCells(`${colLetter(col)}${rTop}:${colLetter(col)}${rBot}`);
        ws.getCell(rTop, col).value = v;
        ws.getCell(rTop, col).alignment = { horizontal: 'center', vertical: 'middle' };
      });
    }

    for (let r = rTop; r <= rBot; r++) {
      ws.getRow(r).height = 17;
      for (let c = 1; c <= totalCols; c++) {
        const cell = ws.getCell(r, c);
        if (!cell.font) {
          cell.font = { name: 'Times New Roman', size: 10 };
        }
        if (c === 2 || c === 4) {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        } else if (c >= dateStartCol) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
        cell.border = THIN_BORDER;
        if (holidayCols.has(c)) {
          cell.fill = GRAY_FILL;
        }
      }
    }

    currentRow += 2;
  });

  // Signature block below last row
  const sigStart = currentRow + 1;
  const sigCol = Math.max(6, totalCols - 6);
  const endDay = getPeriodEndDate(year, month, period);

  ws.getCell(sigStart, sigCol).value = `${settings.city}, ${endDay} ${monthName} ${year}`;
  ws.getCell(sigStart + 1, sigCol).value = settings.principalTitle;
  ws.getCell(sigStart + 5, sigCol).value = settings.principalName;
  ws.getCell(sigStart + 6, sigCol).value = settings.principalNip;

  for (const offset of [0, 1, 5, 6]) {
    const c = ws.getCell(sigStart + offset, sigCol);
    c.font = {
      name: 'Times New Roman',
      size: 10,
      bold: offset === 5,
    };
  }
}

function sanitizeSheetName(name: string): string {
  return name.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
}

export async function exportCategoryToExcel(category: CategoryGroup, state: AppState) {
  const wb = new ExcelJS.Workbook();
  const { month, year } = state.settings;
  const lastDay = getDaysInMonth(year, month);

  buildPeriodSheet(wb, '1-11', category, state, '1-11');
  buildPeriodSheet(wb, '12-22', category, state, '12-22');
  buildPeriodSheet(wb, `23-${lastDay}`, category, state, '23-end');

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Daftar_Hadir_${category.label.replace(/\s+/g, '_')}_${getMonthName(month)}_${year}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportAllCategoriesToExcel(state: AppState) {
  const wb = new ExcelJS.Workbook();
  const { month, year } = state.settings;
  const lastDay = getDaysInMonth(year, month);

  for (const category of state.categories) {
    buildPeriodSheet(wb, sanitizeSheetName(`${category.label} 1-11`), category, state, '1-11');
    buildPeriodSheet(wb, sanitizeSheetName(`${category.label} 12-22`), category, state, '12-22');
    buildPeriodSheet(
      wb,
      sanitizeSheetName(`${category.label} 23-${lastDay}`),
      category,
      state,
      '23-end',
    );
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Daftar_Hadir_Lengkap_${getMonthName(month)}_${year}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportEventAttendanceToExcel(
  config: EventAttendanceConfig,
  settings: AppState['settings'],
) {
  const wb = new ExcelJS.Workbook();
  const buildSheet = (sheetName: string, withNik: boolean) => {
    const ws = wb.addWorksheet(sheetName, {
      pageSetup: { orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    const lastCol = withNik ? 'G' : 'F';
    const totalCols = withNik ? 7 : 6;

    ws.getColumn(1).width = 5;
    ws.getColumn(2).width = 30;
    if (withNik) {
      ws.getColumn(3).width = 20;
      ws.getColumn(4).width = 24;
      ws.getColumn(5).width = 16;
      ws.getColumn(6).width = 12;
      ws.getColumn(7).width = 12;
    } else {
      ws.getColumn(3).width = 24;
      ws.getColumn(4).width = 16;
      ws.getColumn(5).width = 12;
      ws.getColumn(6).width = 12;
    }

    const headerLines = [
      settings.schoolHeaderLine1,
      settings.schoolHeaderLine2,
      settings.schoolName,
      settings.schoolAddress,
      settings.schoolNssNpsn,
      settings.schoolContact,
    ];
    headerLines.forEach((txt, idx) => {
      const r = idx + 1;
      ws.mergeCells(`A${r}:${lastCol}${r}`);
      const c = ws.getCell(`A${r}`);
      c.value = txt;
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.font = {
        name: 'Times New Roman',
        size: idx === 2 ? 14 : idx <= 1 ? 12 : 9,
        bold: idx <= 2,
      };
    });

    ws.mergeCells(`A8:${lastCol}8`);
    ws.getCell('A8').value = 'DAFTAR HADIR GURU DAN PEGAWAI';
    ws.getCell('A8').font = { name: 'Times New Roman', size: 12, bold: true };
    ws.getCell('A8').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`A10:${lastCol}10`);
    ws.getCell('A10').value = `KEGIATAN : ${config.kegiatan || '_________________________________________'}`;
    ws.getCell('A10').font = { name: 'Times New Roman', size: 11, bold: true };
    ws.getCell('A10').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`A11:${lastCol}11`);
    ws.getCell('A11').value = `HARI, TANGGAL : ${config.hariTanggal || '________________'}   JAM : ${config.jam || '______'} WIB`;
    ws.getCell('A11').font = { name: 'Times New Roman', size: 11, bold: true };
    ws.getCell('A11').alignment = { horizontal: 'center', vertical: 'middle' };

    // Table headers row 13-14
    ws.mergeCells('A13:A14');
    ws.getCell('A13').value = 'NO';
    ws.mergeCells('B13:B14');
    ws.getCell('B13').value = 'N A M A';
    if (withNik) {
      ws.mergeCells('C13:C14');
      ws.getCell('C13').value = 'NIK';
      ws.mergeCells('D13:D14');
      ws.getCell('D13').value = 'N I P';
      ws.mergeCells('E13:E14');
      ws.getCell('E13').value = 'JABATAN';
      ws.mergeCells('F13:G14');
      ws.getCell('F13').value = 'TANDA TANGAN';
    } else {
      ws.mergeCells('C13:C14');
      ws.getCell('C13').value = 'N I P';
      ws.mergeCells('D13:D14');
      ws.getCell('D13').value = 'JABATAN';
      ws.mergeCells('E13:F14');
      ws.getCell('E13').value = 'TANDA TANGAN';
    }

    for (let r = 13; r <= 14; r++) {
      ws.getRow(r).height = 18;
      for (let c = 1; c <= totalCols; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: 'Times New Roman', size: 10, bold: true };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = THIN_BORDER;
      }
    }

    let rowIdx = 15;
    config.employees.forEach((emp, idx) => {
      const no = idx + 1;
      ws.getCell(rowIdx, 1).value = no;
      ws.getCell(rowIdx, 2).value = emp.nama;
      if (withNik) {
        ws.getCell(rowIdx, 3).value = emp.nik;
        ws.getCell(rowIdx, 4).value = emp.nip;
        ws.getCell(rowIdx, 5).value = emp.jabatan;
        ws.mergeCells(`F${rowIdx}:G${rowIdx}`);
        ws.getCell(rowIdx, 6).value = no;
      } else {
        ws.getCell(rowIdx, 3).value = emp.nip;
        ws.getCell(rowIdx, 4).value = emp.jabatan;
        ws.mergeCells(`E${rowIdx}:F${rowIdx}`);
        ws.getCell(rowIdx, 5).value = no;
      }

      ws.getRow(rowIdx).height = 20;
      for (let c = 1; c <= totalCols; c++) {
        const cell = ws.getCell(rowIdx, c);
        cell.font = { name: 'Times New Roman', size: 10 };
        cell.border = THIN_BORDER;
        cell.alignment = {
          horizontal: c === 2 ? 'left' : 'center',
          vertical: 'middle',
        };
      }
      rowIdx++;
    });

    const sigRow = rowIdx + 1;
    const sigCol = withNik ? 'E' : 'D';
    ws.mergeCells(`${sigCol}${sigRow}:${lastCol}${sigRow}`);
    ws.getCell(`${sigCol}${sigRow}`).value = `${settings.city}, ${config.tanggalTtd || '___________________'}`;
    ws.mergeCells(`${sigCol}${sigRow + 1}:${lastCol}${sigRow + 1}`);
    ws.getCell(`${sigCol}${sigRow + 1}`).value = settings.principalTitle;
    ws.mergeCells(`${sigCol}${sigRow + 5}:${lastCol}${sigRow + 5}`);
    ws.getCell(`${sigCol}${sigRow + 5}`).value = settings.principalName;
    ws.getCell(`${sigCol}${sigRow + 5}`).font = { name: 'Times New Roman', size: 10, bold: true };
    ws.mergeCells(`${sigCol}${sigRow + 6}:${lastCol}${sigRow + 6}`);
    ws.getCell(`${sigCol}${sigRow + 6}`).value = settings.principalNip;
  };

  buildSheet('Tanpa NIK', false);
  buildSheet('Dengan NIK', true);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Daftar_Hadir_Guru_dan_Pegawai_${settings.year}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
