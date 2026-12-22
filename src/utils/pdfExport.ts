import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getActivePrintConfig, getJsPdfFormat } from './printConfig';
import { parseNomorSuratSegments } from './letterTextFormat';
import {
  AppSettings,
  AppState,
  CategoryGroup,
  EventAttendanceConfig,
  PeriodKey,
  PiketTuConfig,
  PipKeteranganData,
  PipKuasaData,
  SppdData,
  SkKepalaSekolahData,
  StudentRecord,
  SuratKeteranganGuruData,
  SuratKeteranganSiswaData,
  SuratRekomendasiSiswaData,
  SuratKuasaData,
  SuratPengantarData,
  SuratTugasGuruData,
  SuratTugasSiswaData,
  YearlyStudent,
} from '../types';
import {
  BULAN_INDONESIA,
  getHolidayReason,
  getMonthName,
  getPeriodDays,
  getPeriodEndDate,
} from './dateUtils';

export interface PdfOutputResult {
  fileName: string;
  fileType: string;
  dataUrl: string;
}

function finalizePdf(doc: jsPDF, fileName: string, skipDownload = false): PdfOutputResult {
  const dataUrl = doc.output('datauristring');
  if (!skipDownload) {
    doc.save(fileName);
  }
  return { fileName, fileType: 'application/pdf', dataUrl };
}

function createConfiguredPdf(): jsPDF {
  const cfg = getActivePrintConfig();
  return new jsPDF({
    orientation: cfg.orientation,
    unit: 'mm',
    format: getJsPdfFormat(cfg.paperSize),
  });
}

function addConfiguredPage(doc: jsPDF): void {
  const cfg = getActivePrintConfig();
  doc.addPage(getJsPdfFormat(cfg.paperSize), cfg.orientation);
}

function formatIndoDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = BULAN_INDONESIA[monthIdx] || '';
  const capitalized =
    monthName.charAt(0).toUpperCase() + monthName.slice(1).toLowerCase();
  return `${day} ${capitalized} ${year}`;
}

let cachedSchoolLogoDataUrl: string | null = null;
let cachedKediriLogoDataUrl: string | null = null;

async function getLogoDataUrl(variant: 'school' | 'kediri' = 'school'): Promise<string | null> {
  if (variant === 'school' && cachedSchoolLogoDataUrl) return cachedSchoolLogoDataUrl;
  if (variant === 'kediri' && cachedKediriLogoDataUrl) return cachedKediriLogoDataUrl;
  const path = variant === 'kediri' ? '/logo-kediri.png' : '/logo-smpn4pare.jpg';
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : null;
        if (variant === 'kediri') cachedKediriLogoDataUrl = result;
        else cachedSchoolLogoDataUrl = result;
        resolve(result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function appendAttendancePeriodToDoc(
  doc: jsPDF,
  category: CategoryGroup,
  state: AppState,
  period: PeriodKey,
  isFirstPage: boolean,
) {
  if (!isFirstPage) {
    addConfiguredPage(doc);
  }

  const { settings, holidays, attendance, recap } = state;
  const { month, year } = settings;
  const monthName = getMonthName(month);
  const days = getPeriodDays(year, month, period);
  const isLastPeriod = period === '23-end';
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text(`${category.titlePrefix} ${settings.schoolName}`, pageWidth / 2, 12, {
    align: 'center',
  });
  doc.setFontSize(10.5);
  doc.text(`BULAN ${monthName} ${year}`, pageWidth / 2, 17, { align: 'center' });

  const holidayDaySet = new Set<number>();
  days.forEach((d) => {
    if (getHolidayReason(year, month, d, holidays)) {
      holidayDaySet.add(d);
    }
  });

  // Build 3-row header
  const headerRow1: any[] = [
    { content: 'NO.', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
    { content: 'NAMA\nNIP.', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
    { content: 'GOL', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
    { content: 'JABATAN', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
    { content: 'WAKTU', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
    {
      content: 'TANGGAL',
      colSpan: days.length * 2,
      styles: { halign: 'center', valign: 'middle' },
    },
  ];
  if (isLastPeriod) {
    headerRow1.push({
      content: 'REKAPITULASI',
      colSpan: 4,
      styles: { halign: 'center', valign: 'middle' },
    });
  }

  const headerRow2: any[] = days.map((d) => ({
    content: String(d),
    colSpan: 2,
    styles: {
      halign: 'center',
      valign: 'middle',
      fillColor: holidayDaySet.has(d) ? [156, 163, 175] : [248, 250, 252],
    },
  }));
  if (isLastPeriod) {
    ['S', 'I', 'A', 'DL'].forEach((lbl) => {
      headerRow2.push({
        content: lbl,
        rowSpan: 2,
        styles: { halign: 'center', valign: 'middle', fillColor: [248, 250, 252] },
      });
    });
  }

  const headerRow3: any[] = [];
  days.forEach((d) => {
    const fill: [number, number, number] = holidayDaySet.has(d)
      ? [156, 163, 175]
      : [248, 250, 252];
    headerRow3.push({ content: 'Jam', styles: { halign: 'center', fillColor: fill } });
    headerRow3.push({ content: 'Ttd', styles: { halign: 'center', fillColor: fill } });
  });

  const body: any[] = [];
  if (category.employees.length === 0) {
    const totalCols = 5 + days.length * 2 + (isLastPeriod ? 4 : 0);
    body.push([
      {
        content: 'Belum ada data nama pada kategori ini.',
        colSpan: totalCols,
        styles: { halign: 'center', textColor: [100, 116, 139] },
      },
    ]);
  } else {
    category.employees.forEach((emp, idx) => {
      const pagiRow: any[] = [
        { content: String(idx + 1), rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: emp.nama, styles: { halign: 'left', fontStyle: 'bold' } },
        {
          content: emp.golongan || '-',
          rowSpan: 2,
          styles: { halign: 'center', valign: 'middle' },
        },
        {
          content: emp.jabatanBaris2
            ? `${emp.jabatanBaris1}\n${emp.jabatanBaris2}`
            : emp.jabatanBaris1 || '',
          rowSpan: 2,
          styles: { halign: 'left', valign: 'middle' },
        },
        { content: 'Pagi', styles: { halign: 'center', valign: 'middle' } },
      ];

      const siangRow: any[] = [
        { content: emp.nip || '', styles: { halign: 'left', fontSize: 6.5 } },
        { content: 'Siang', styles: { halign: 'center', valign: 'middle' } },
      ];

      days.forEach((d) => {
        const key = `${category.id}::${emp.id}::${year}-${month}::${d}`;
        const entry = attendance[key];
        const isHol = holidayDaySet.has(d);
        const cellStyle = isHol
          ? { halign: 'center', valign: 'middle', fillColor: [156, 163, 175] }
          : { halign: 'center', valign: 'middle' };

        pagiRow.push({ content: entry?.pagiJam || '', styles: cellStyle });
        pagiRow.push({ content: entry?.pagiTtd || '', styles: cellStyle });
        siangRow.push({ content: entry?.siangJam || '', styles: cellStyle });
        siangRow.push({ content: entry?.siangTtd || '', styles: cellStyle });
      });

      if (isLastPeriod) {
        const rKey = `${category.id}::${emp.id}::${year}-${month}`;
        const rEntry = recap[rKey] || {};
        [rEntry.s || '', rEntry.i || '', rEntry.a || '', rEntry.dl || ''].forEach((v) => {
          pagiRow.push({
            content: v,
            rowSpan: 2,
            styles: { halign: 'center', valign: 'middle' },
          });
        });
      }

      body.push(pagiRow, siangRow);
    });
  }

  autoTable(doc, {
    startY: 21,
    head: [headerRow1, headerRow2, headerRow3],
    body,
    theme: 'grid',
    margin: { left: 8, right: 8, top: 10, bottom: 10 },
    styles: {
      font: 'times',
      fontSize: 7,
      cellPadding: 1.1,
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7,
    },
    columnStyles: {
      0: { cellWidth: 7 },
      1: { cellWidth: 44 },
      2: { cellWidth: 9 },
      3: { cellWidth: 28 },
      4: { cellWidth: 10 },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 140;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY + 6;
  if (sigY + 26 > pageHeight) {
    addConfiguredPage(doc);
    sigY = 18;
  }

  const sigX = pageWidth - 68;
  const endDay = getPeriodEndDate(year, month, period);
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.text(`${settings.city}, ${endDay} ${monthName} ${year}`, sigX, sigY);
  doc.text(settings.principalTitle, sigX, sigY + 4.5);
  doc.setFont('times', 'bold');
  doc.text(settings.principalName, sigX, sigY + 20);
  doc.setFont('times', 'normal');
  doc.text(settings.principalNip, sigX, sigY + 24.5);
}

export function exportCategoryToPdf(
  category: CategoryGroup,
  state: AppState,
  skipDownload = false,
): PdfOutputResult {
  const doc = createConfiguredPdf();
  const { month, year } = state.settings;
  appendAttendancePeriodToDoc(doc, category, state, '1-11', true);
  appendAttendancePeriodToDoc(doc, category, state, '12-22', false);
  appendAttendancePeriodToDoc(doc, category, state, '23-end', false);
  return finalizePdf(
    doc,
    `Daftar_Hadir_${category.label.replace(/\s+/g, '_')}_${getMonthName(month)}_${year}.pdf`,
    skipDownload,
  );
}

export function exportAllCategoriesToPdf(
  state: AppState,
  skipDownload = false,
): PdfOutputResult {
  const doc = createConfiguredPdf();
  const { month, year } = state.settings;
  let first = true;
  for (const cat of state.categories) {
    for (const p of ['1-11', '12-22', '23-end'] as PeriodKey[]) {
      appendAttendancePeriodToDoc(doc, cat, state, p, first);
      first = false;
    }
  }
  return finalizePdf(
    doc,
    `Daftar_Hadir_Lengkap_${getMonthName(month)}_${year}.pdf`,
    skipDownload,
  );
}

async function drawLetterHeader(
  doc: jsPDF,
  settings: AppSettings,
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logo = await getLogoDataUrl('kediri');
  if (logo) {
    doc.addImage(logo, 'PNG', 22, 19.5, 24, 27.5);
  }

  // Center Kop text cleanly beside logo, matching Word kop layout
  const centerX = pageWidth / 2 + 11;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.text(settings.schoolHeaderLine1, centerX, 23, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.schoolHeaderLine2, centerX, 29, { align: 'center' });
  doc.setFontSize(16);
  doc.text(settings.schoolName, centerX, 35.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(settings.schoolAddress, centerX, 40.5, { align: 'center' });
  doc.text(settings.schoolNssNpsn, centerX, 44.8, { align: 'center' });
  const contactText = /^website\s*:/i.test(settings.schoolContact)
    ? settings.schoolContact
    : `Website : ${settings.schoolContact}`;
  doc.text(contactText, centerX, 49.1, { align: 'center' });

  // Garis atas tipis, garis bawah tebal (sesuai gambar kop surat)
  doc.setLineWidth(0.3);
  doc.line(20, 51.5, pageWidth - 20, 51.5);
  doc.setLineWidth(1.0);
  doc.line(20, 52.8, pageWidth - 20, 52.8);

  return 60;
}

function drawLetterTitle(
  doc: jsPDF,
  y: number,
  title: string,
  nomorSurat: string,
  nomorPrefix = 'Nomor :',
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, pageWidth / 2, y, { align: 'center' });
  const textWidth = doc.getTextWidth(title);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - textWidth / 2, y + 1, pageWidth / 2 + textWidth / 2, y + 1);

  doc.setFontSize(12);
  const nomorSegments = parseNomorSuratSegments(nomorSurat || '-');
  const segments = [{ text: `${nomorPrefix} `, bold: false }, ...nomorSegments];
  let totalW = 0;
  for (const seg of segments) {
    doc.setFont('helvetica', seg.bold ? 'bold' : 'normal');
    totalW += doc.getTextWidth(seg.text);
  }
  let cursorX = pageWidth / 2 - totalW / 2;
  for (const seg of segments) {
    doc.setFont('helvetica', seg.bold ? 'bold' : 'normal');
    doc.text(seg.text, cursorX, y + 6.5);
    cursorX += doc.getTextWidth(seg.text);
  }
  doc.setFont('helvetica', 'normal');
  return y + 16;
}

function drawKeyValueRows(
  doc: jsPDF,
  startY: number,
  rows: Array<[string, string]>,
  labelX = 28,
  colonX = 88,
  valueX = 92,
): number {
  let y = startY;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const maxLabelW = rows.reduce((max, [label]) => Math.max(max, doc.getTextWidth(label)), 0);
  const dynamicColonX = Math.max(colonX, labelX + maxLabelW + 4);
  const dynamicValueX = Math.max(valueX, dynamicColonX + 4);
  const maxWidth = doc.internal.pageSize.getWidth() - dynamicValueX - 20;
  rows.forEach(([label, val]) => {
    doc.text(label, labelX, y);
    doc.text(':', dynamicColonX, y);
    const lines = doc.splitTextToSize(val || '-', maxWidth);
    doc.text(lines, dynamicValueX, y);
    y += Math.max(1, lines.length) * 5.6 + 0.6;
  });
  return y + 3;
}

function drawPrincipalSignature(
  doc: jsPDF,
  y: number,
  settings: AppSettings,
  tanggalSurat: string,
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const sigX = pageWidth - 78;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(`${settings.city}, ${formatIndoDate(tanggalSurat)}`, sigX, y);
  doc.text(settings.principalTitle, sigX, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.text(settings.principalName, sigX, y + 26);
  doc.setFont('helvetica', 'normal');
  if (settings.principalRank) {
    doc.text(settings.principalRank, sigX, y + 31);
    doc.text(settings.principalNip, sigX, y + 36);
  } else {
    doc.text(settings.principalNip, sigX, y + 31);
  }
}

export async function exportSuratKeteranganGuruPdf(
  data: SuratKeteranganGuruData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  y = drawLetterTitle(doc, y, 'SURAT KETERANGAN', data.nomorSurat);

  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Yang bertanda tangan dibawah ini :', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama', data.pejabatNama],
    ['N I P', data.pejabatNip],
    ['Pangkat Gol. Ruang', data.pejabatPangkat],
    ['Jabatan', data.pejabatJabatan],
  ]);

  doc.text('Dengan ini menerangkan bahwa :', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama / NIP', `${data.nama} / ${data.nip || '-'}`],
    ['Pangkat / Gol. Ruang', data.pangkatGolongan || '-'],
    ['Jabatan', data.jabatan],
    ['Unit Kerja', data.unitKerja || settings.schoolName],
  ]);

  doc.setFont('helvetica', data.boldBody ? 'bold' : 'normal');
  const bodyLines = doc.splitTextToSize(data.isiKeterangan || '-', maxW);
  if (data.centerBody) {
    doc.text(bodyLines, pageWidth / 2, y, { align: 'center' });
  } else {
    doc.text(bodyLines, 20, y);
  }
  y += bodyLines.length * 5.8 + 5;

  doc.setFont('helvetica', 'normal');
  const closing = doc.splitTextToSize(
    'Demikian Surat Keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.8 + 10;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  return finalizePdf(
    doc,
    `Surat_Keterangan_${(data.nama || 'Guru').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportSuratTugasGuruPdf(
  data: SuratTugasGuruData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  y = drawLetterTitle(doc, y, 'SURAT PERINTAH TUGAS', data.nomorSurat, 'No. :');

  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  if (data.dasarSurat.trim()) {
    doc.text('Dasar', 20, y);
    doc.text(':', 38, y);
    y += 5.5;
    const dasar = doc.splitTextToSize(data.dasarSurat, pageWidth - 58);
    doc.text(dasar, 38, y);
    y += dasar.length * 5.5 + 4;
  }

  const intro = doc.splitTextToSize(
    `Yang bertanda tangan di bawah ini Kepala ${settings.schoolName} Kabupaten Kediri, dengan ini memberi tugas kepada :`,
    pageWidth - 58,
  );
  doc.text(intro, 38, y);
  y += intro.length * 5.5 + 4;

  data.teachers.forEach((t) => {
    y = drawKeyValueRows(
      doc,
      y,
      [
        ['N a m a', t.nama],
        ['N I P', t.nip || '-'],
        ['Pangkat/Gol.Ruang', t.pangkatGolongan || '-'],
        ['Jabatan', t.jabatan || '-'],
      ],
      44,
      82,
      86,
    );
  });

  y = drawKeyValueRows(
    doc,
    y - 2,
    [['Unit kerja', data.unitKerja || settings.schoolName]],
    44,
    82,
    86,
  );

  doc.setFont('helvetica', 'normal');
  doc.text('U n t u k', 20, y);
  doc.text(':', 40, y);
  y += 6;

  doc.setFont('helvetica', data.boldTugas ? 'bold' : 'normal');
  const tugasLines = doc.splitTextToSize(data.tugas || '-', pageWidth - 58);
  if (data.centerTugas) {
    doc.text(`1. ${data.tugas || '-'}`, pageWidth / 2, y, { align: 'center' });
    y += Math.max(1, tugasLines.length) * 5.5 + 2;
  } else {
    doc.text('1.', 30, y);
    doc.text(tugasLines, 38, y);
    y += tugasLines.length * 5.5 + 2;
  }

  doc.setFont('helvetica', 'normal');
  y = drawKeyValueRows(
    doc,
    y,
    [
      ['Hari / Tanggal', data.hariTanggal],
      ['Jam', data.jam],
      ['Tempat', data.tempat],
    ],
    44,
    82,
    86,
  );

  doc.text('2.', 30, y);
  doc.text('Melaksanakan tugas ini dengan penuh tanggung jawab', 38, y);
  y += 5.5;
  doc.text('3.', 30, y);
  doc.text('Melaporkan Hasil Kegiatan', 38, y);
  y += 8;

  const closing = doc.splitTextToSize(
    'Demikian Surat Tugas ini dibuat untuk dilaksanakan dan dipergunakan sebagaimana mestinya. Apabila dikemudian hari terdapat kekeliruan dalam Surat ini, akan diadakan perbaikan.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.5 + 8;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  return finalizePdf(
    doc,
    `Surat_Tugas_${(data.teachers[0]?.nama || 'Guru').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportSuratPengantarPdf(
  data: SuratPengantarData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, pageWidth - 18, y, {
    align: 'right',
  });
  y += 8;

  doc.text('Kepada :', 118, y);
  y += 5.5;
  const ythLines = doc.splitTextToSize(`Yth. ${data.kepadaYth}`, 74);
  doc.text(ythLines, 118, y);
  y += ythLines.length * 5.2;
  if (data.tujuanAlamat) {
    const addr = doc.splitTextToSize(data.tujuanAlamat, 74);
    doc.text(addr, 118, y);
    y += addr.length * 5.2;
  }
  doc.text('Di –', 118, y);
  y += 5.2;
  doc.text(`       ${data.tujuanKota}`, 118, y);
  y += 12;

  y = drawLetterTitle(doc, y, 'S U R A T - P E N G A N T A R', data.nomorSurat);

  autoTable(doc, {
    startY: y,
    head: [['No.', 'URAIAN', 'JUMLAH', 'KETERANGAN']],
    body: data.rows.map((r, idx) => [
      `${idx + 1}.`,
      r.uraian || '-',
      r.jumlah || '-',
      r.keterangan || '',
    ]),
    theme: 'plain',
    margin: { left: 18, right: 18 },
    styles: {
      font: 'helvetica',
      fontSize: 10.5,
      textColor: [15, 23, 42],
      cellPadding: 2.5,
      valign: 'top',
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'normal',
      halign: 'center',
      lineColor: [30, 41, 59],
      lineWidth: { top: 0.3, bottom: 0.3, left: 0.3, right: 0.3 },
    },
    bodyStyles: {
      lineColor: [30, 41, 59],
      lineWidth: { top: 0, bottom: 0, left: 0.3, right: 0.3 },
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 26, halign: 'center' },
      3: { cellWidth: 48 },
    },
    didDrawPage: (hookData) => {
      const table = hookData.table;
      const startX = table.settings.margin.left;
      const endX = pageWidth - table.settings.margin.right;
      const finalY = hookData.cursor?.y || y;
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.3);
      doc.line(startX, finalY, endX, finalY);
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 30) + 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  doc.text('Diterima Tgl __________________', 20, y);
  doc.text('Mengetahui,', pageWidth - 78, y);
  y += 5.5;
  doc.text('Yang Menerima,', 20, y);
  doc.text(settings.principalTitle, pageWidth - 78, y);

  y += 22;
  doc.text('_____________________', 20, y);
  doc.text(settings.principalName, pageWidth - 78, y);
  if (settings.principalRank) {
    doc.text(settings.principalRank, pageWidth - 78, y + 5);
    doc.text(settings.principalNip, pageWidth - 78, y + 10);
  } else {
    doc.text(settings.principalNip, pageWidth - 78, y + 5);
  }

  return finalizePdf(
    doc,
    `Surat_Pengantar_${data.tanggalSurat || 'dokumen'}.pdf`,
    skipDownload,
  );
}

export async function exportSppdPdf(
  data: SppdData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SURAT PERINTAH PERJALANAN DINAS', pageWidth / 2, y, { align: 'center' });
  y += 6;

  autoTable(doc, {
    startY: y,
    body: [
      ['1.', 'Pejabat yang berwenang memberi perintah', data.pejabatBerwenang],
      ['2.', 'Nama Pegawai yang diperintah', data.namaPegawai],
      [
        '3.',
        'a. Pangkat dan Golongan\nb. Jabatan\nc. Tingkat menurut peraturan perjalanan dinas',
        `a. ${data.pangkatGolongan}\nb. ${data.jabatan}\nc. ${data.tingkatPerjalanan || '-'}`,
      ],
      ['4.', 'Maksud Perjalanan Dinas', data.maksudPerjalanan],
      ['5.', 'Alat angkut yang dipergunakan', data.alatAngkut],
      ['6.', 'a. Tempat berangkat\nb. Tempat Tujuan', `a. ${data.tempatBerangkat}\nb. ${data.tempatTujuan}`],
      [
        '7.',
        'a. Lamanya perjalanan dinas\nb. Tanggal berangkat\nc. Tanggal harus kembali / Tiba di tempat baru *)',
        `a. ${data.lamanya}\nb. ${data.tanggalBerangkat}\nc. ${data.tanggalKembali}`,
      ],
      ['8.', 'Pengikut', data.pengikut || '-'],
      [
        '9.',
        'Pembebanan anggaran :\na. Instansi\nb. Fungsi/Sub Fungsi/Program/Kegiatan/MAK',
        `\na. ${data.instansi || '-'}\nb. ${data.mataAnggaran || '-'}`,
      ],
      ['10.', 'Keterangan lain-lain', data.keteranganLain || '-'],
    ],
    theme: 'grid',
    margin: { left: 16, right: 16 },
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      valign: 'top',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 78 },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || 210) + 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.text('*) Coret yang tidak perlu', 16, y);
  y += 6;

  drawPrincipalSignature(doc, y, settings, data.tanggalDikeluarkan);

  // Page 2: SPPD Back Sheet
  addConfiguredPage(doc);
  autoTable(doc, {
    startY: 16,
    body: [
      [
        '',
        `I. Berangkat dari : ${data.tempatBerangkat}\n   Pada tanggal : ${data.tanggalBerangkat}\n   Ke : ${data.tempatTujuan}`,
      ],
      [
        `II. Tiba di : ${data.tempatTujuan}\n    Pada Tanggal : ${data.tanggalBerangkat}\n    Kepala :\n\n\n    ..............................\n    NIP.`,
        `Berangkat dari : ${data.tempatTujuan}\nKe : ${data.tempatBerangkat}\nPada tanggal : ${data.tanggalKembali}\nKepala :\n\n\n..............................\nNIP.`,
      ],
      [
        `III. Tiba di :\n     Pada Tanggal :\n     Kepala :\n\n\n     ..............................\n     NIP.`,
        `Berangkat dari :\nKe :\nPada tanggal :\nKepala :\n\n\n..............................\nNIP.`,
      ],
      [
        `IV. Tiba di :\n    Pada Tanggal :\n    Kepala :\n\n\n    ..............................\n    NIP.`,
        `Berangkat dari :\nKe :\nPada tanggal :\nKepala :\n\n\n..............................\nNIP.`,
      ],
      [
        `V. Tiba Kembali di : ${data.tempatBerangkat}\n   Pada tanggal : ${data.tanggalKembali}`,
        `Telah diperiksa dengan keterangan bahwa perjalanan tersebut benar-benar dilakukan atas perintahnya dan semata-mata kepentingan jabatan dalam waktu yang sesingkat-singkatnya.\n\n${settings.principalTitle}\n\n\n${settings.principalName}\n${settings.principalNip}`,
      ],
      [{ content: 'VI. Catatan lain-lain :', colSpan: 2 }],
      [
        {
          content:
            'VII. Perhatian :\nPejabat yang berwenang menerbitkan SPPD, Pegawai yang melakukan Perjalanan Dinas, Para pejabat yang mengesahkan tanggal berangkat/tiba serta bendaharawan bertanggungjawab berdasarkan peraturan-peraturan Keuangan Negara, apabila Negara menderita rugi akibat kesalahan, kelalaian dan kealpaannya.',
          colSpan: 2,
        },
      ],
    ],
    theme: 'grid',
    margin: { left: 16, right: 16 },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      valign: 'top',
    },
    columnStyles: {
      0: { cellWidth: 88 },
      1: { cellWidth: 90 },
    },
  });

  return finalizePdf(
    doc,
    `SPPD_${(data.namaPegawai || 'Pegawai').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportSuratTugasSiswaPdf(
  data: SuratTugasSiswaData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  y = drawLetterTitle(doc, y, 'SURAT TUGAS SISWA', data.nomorSurat);

  const maxW = doc.internal.pageSize.getWidth() - 40;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  if (data.dasarSurat.trim()) {
    const dasar = doc.splitTextToSize(`Dasar : ${data.dasarSurat}`, maxW);
    doc.text(dasar, 20, y);
    y += dasar.length * 5.8 + 5;
  }

  const intro = doc.splitTextToSize(
    `Kepala ${settings.schoolName} menugaskan kepada nama-nama siswa berikut ini:`,
    maxW,
  );
  doc.text(intro, 20, y);
  y += intro.length * 5.8 + 3;

  autoTable(doc, {
    startY: y,
    head: [['No.', 'Nama Siswa', 'NISN', 'Kelas']],
    body: data.students.map((s, idx) => [String(idx + 1), s.nama || '-', s.nisn || '-', s.kelas || '-']),
    theme: 'grid',
    margin: { left: 20, right: 20 },
    styles: {
      font: 'helvetica',
      fontSize: 10,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 35, halign: 'center' },
      3: { cellWidth: 25, halign: 'center' },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 20) + 8;

  y = drawKeyValueRows(doc, y, [
    ['Kegiatan', data.kegiatan],
    ['Hari / Tanggal', data.hariTanggal],
    ['Waktu', data.waktu],
    ['Tempat', data.tempat],
    ['Guru Pembimbing', `${data.pembimbing}${data.nipPembimbing ? ` (${data.nipPembimbing})` : ''}`],
  ]);

  const closing = doc.splitTextToSize(
    'Demikian surat tugas ini dibuat untuk dilaksanakan dengan sebaik-baiknya serta menjaga nama baik sekolah.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.8 + 10;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  return finalizePdf(
    doc,
    `Surat_Tugas_Siswa_${data.tanggalSurat || 'dokumen'}.pdf`,
    skipDownload,
  );
}

export async function exportSuratKeteranganSiswaPdf(
  data: SuratKeteranganSiswaData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;

  const titleMap: Record<SuratKeteranganSiswaData['template'], string> = {
    lomba: 'SURAT KETERANGAN',
    penerimaan: 'SURAT KETERANGAN PENERIMAAN SISWA',
    'tidak-ada-skl': 'SURAT KETERANGAN',
    kehilangan: 'SURAT KETERANGAN KEHILANGAN',
    'penulisan-ijazah': 'SURAT KETERANGAN',
  };
  y = drawLetterTitle(doc, y, titleMap[data.template], data.nomorSurat);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  if (data.template === 'lomba') {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.pejabatNama],
      ['N I P', data.pejabatNip],
      ['Pangkat Gol. Ruang', data.pejabatPangkat],
      ['Jabatan', data.pejabatJabatan],
      ['Unit Kerja', data.unitKerja || settings.schoolName],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Tempat, tanggal lahir', data.tempatTanggalLahir],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Nama Orang Tua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['Kelas', data.kelas],
      ['Asal Sekolah', settings.schoolName],
    ]);
    const p1 = doc.splitTextToSize(`1. Benar Merupakan peserta didik berstatus aktif dari ${settings.schoolName}`, maxW);
    const p2 = doc.splitTextToSize(`2. ${data.keperluanLomba}`, maxW);
    doc.text(p1, 20, y);
    y += p1.length * 5.5 + 1;
    doc.text(p2, 20, y);
    y += p2.length * 5.5 + 4;
    const cl = doc.splitTextToSize('Demikian Surat Keterangan ini dibuat dengan sebenarnya tanpa ada paksaan dari pihak manapun.', maxW);
    doc.text(cl, 20, y);
    y += cl.length * 5.5 + 10;
  } else if (data.template === 'penerimaan') {
    doc.text(`Yang bertanda tangan di bawah ini Kepala Sekolah ${settings.schoolName}`, 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.pejabatNama],
      ['NIP', data.pejabatNip],
      ['Jabatan', data.pejabatJabatan],
      ['NUPTK', data.pejabatNuptk],
      ['Pangkat, Gol. Ruang', data.pejabatPangkat],
      ['Unit Kerja', data.unitKerja || settings.schoolName],
      ['Kabupaten', 'Kediri'],
      ['Provinsi', 'Jawa Timur'],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada Siswa :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Tempat, tanggal lahir', data.tempatTanggalLahir],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Agama', data.agama],
      ['Jenis Kelamin', data.jenisKelamin],
      ['Nama Orang Tua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['Sekolah Asal', data.sekolahAsal],
      ['Diterima dikelas', data.diterimaDiKelas],
    ]);
    const body = doc.splitTextToSize(`Sesuai dengan permohonan pindah sekolah orang tua / wali siswa, bahwa yang bersangkutan telah Diterima sebagai siswa di ${settings.schoolName} Kabupaten Kediri.`, maxW);
    doc.text(body, 20, y);
    y += body.length * 5.5 + 3;
    doc.text('Demikian surat keterangan ini di buat, untuk dapat dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  } else if (data.template === 'tidak-ada-skl') {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', data.pejabatNama],
      ['N I P', data.pejabatNip],
      ['Pangkat Gol.Ruang', data.pejabatPangkat],
      ['Jabatan', data.pejabatJabatan],
      ['Unit Kerja', data.unitKerja || settings.schoolName],
      ['NPSN', '20511931'],
      ['Kabupaten', 'Kediri'],
      ['Provinsi', 'Jawa Timur'],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', data.nama],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Tempat dan Tanggal Lahir', data.tempatTanggalLahir],
      ['Nama Orangtua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['Asal Sekolah', settings.schoolName],
    ]);
    const body = doc.splitTextToSize(
      data.isiTidakAdaSkhu ||
        'Bahwa pada tahun Ajaran 2021/2022 Pemerintah meniadakan Ujian Nasional bagi seluruh pelajar baik SD,SMP,SMA dikarenakan Pandemi COVID-19. Karena hal tersebut Pemerintah tidak menerbitkan Surat Keterangan Hasil Ujian Nasional (SKHUN), Pemerintah hanya menerbitkan Ijazah dan Pihak Sekolah hanya menerbitkan Surat Keterangan Lulus (SKL).',
      maxW,
    );
    doc.text(body, 20, y);
    y += body.length * 5.3 + 4;
    doc.text('Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  } else if (data.template === 'kehilangan') {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', data.pejabatNama],
      ['N I P', data.pejabatNip],
      ['Pangkat Gol.Ruang', data.pejabatPangkat],
      ['Jabatan', data.pejabatJabatan],
      ['Unit Kerja', data.unitKerja || settings.schoolName],
      ['NPSN', '20511931'],
      ['Kabupaten', 'Kediri'],
      ['Provinsi', 'Jawa Timur'],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', data.nama],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Tempat dan Tanggal Lahir', data.tempatTanggalLahir],
      ['Nama Orangtua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['No. KIP', data.noKip],
      ['Asal Sekolah', settings.schoolName],
    ]);
    const b1 = doc.splitTextToSize(
      `Adalah benar siswa ${settings.schoolName} yang telah kehilangan Buku Tabungan Kartu Indonesia Pintar (KIP) dari Bank BRI dengan nomer rekening ${data.noRekeningBri}.`,
      maxW,
    );
    const b2 = doc.splitTextToSize(
      'Sehubungan dengan hal tersebut, Buku Tabungan KIP dinyatakan hilang dan surat keterangan ini dibuat untuk keperluan pengurusan penggantian Buku Tabungan serta pencairan dana KIP.',
      maxW,
    );
    doc.text(b1, 20, y);
    y += b1.length * 5.3 + 3;
    doc.text(b2, 20, y);
    y += b2.length * 5.3 + 3;
    doc.text('Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  } else {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.pejabatNama],
      ['N I P', data.pejabatNip],
      ['Jabatan', data.pejabatJabatan],
      ['Unit Kerja', data.unitKerja || settings.schoolName],
    ]);
    doc.text('Dengan ini menerangkan bahwa :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Nomor Induk', data.nomorInduk],
      ['Nomor Peserta', data.nomorPeserta],
      ['Tempat, Tanggal Lahir', data.tempatTanggalLahir],
      ['Tahun Lulus', data.tahunLulus],
    ]);
    const p1 = doc.splitTextToSize(
      `Adalah benar bahwa nama tersebut di atas merupakan lulusan ${settings.schoolName}. Berdasarkan pemeriksaan terhadap dokumen dan arsip administrasi sekolah, terdapat kesalahan penulisan tempat dan tanggal lahir pada ijazah yang bersangkutan.`,
      maxW,
    );
    doc.text(p1, 20, y);
    y += p1.length * 5.2 + 3;
    doc.text('Adapun perbedaan data tersebut adalah sebagai berikut:', 20, y);
    y += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.text('Data yang tercantum pada Ijazah :', 20, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Tempat, Tanggal Lahir : ${data.ttlIjazah}`, 24, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.text('Data yang benar sesuai dengan arsip/dokumen administrasi sekolah :', 20, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Tempat, Tanggal Lahir : ${data.ttlBenar}`, 24, y);
    y += 7;
    const p2 = doc.splitTextToSize(
      'Surat keterangan ini dibuat untuk digunakan sebagai dokumen pendukung dalam proses pendaftaran / untuk keperluan melamar pekerjaan, serta untuk keperluan administrasi lainnya yang memerlukan penjelasan mengenai perbedaan data tempat dan tanggal lahir pada ijazah.',
      maxW,
    );
    doc.text(p2, 20, y);
    y += p2.length * 5.2 + 3;
    doc.text('Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  }

  if (data.tandaTanganAn) {
    const sigX = pageWidth - 80;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, sigX, y);
    doc.text(`A.n Kepala ${settings.schoolName}`, sigX, y + 5);
    doc.text(data.tandaTanganWakaJabatan, sigX, y + 10);
    doc.setFont('helvetica', 'bold');
    doc.text(data.tandaTanganWakaNama, sigX, y + 28);
    doc.setFont('helvetica', 'normal');
    doc.text(data.tandaTanganWakaNip, sigX, y + 33);
  } else {
    drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  }

  return finalizePdf(
    doc,
    `Surat_Keterangan_Siswa_${(data.nama || 'Siswa').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportSuratKuasaPdf(
  data: SuratKuasaData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  y = drawLetterTitle(doc, y, 'SURAT KUASA', data.nomorSurat);

  const maxW = doc.internal.pageSize.getWidth() - 40;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Yang bertanda tangan di bawah ini:', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama', data.pemberiNama],
    ['NIP / Identitas', data.pemberiNip || '-'],
    ['Jabatan', data.pemberiJabatan],
    ['Alamat', data.pemberiAlamat],
  ]);

  doc.setFont('helvetica', 'italic');
  doc.text('Selanjutnya disebut sebagai PIHAK PERTAMA (Pemberi Kuasa).', 20, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.text('Dengan ini memberikan kuasa penuh kepada:', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama', data.penerimaNama],
    ['NIP / Identitas', data.penerimaNip || '-'],
    ['Jabatan', data.penerimaJabatan],
    ['Alamat', data.penerimaAlamat],
  ]);

  doc.setFont('helvetica', 'italic');
  doc.text('Selanjutnya disebut sebagai PIHAK KEDUA (Penerima Kuasa).', 20, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  const kuasaBody = doc.splitTextToSize(`Untuk keperluan / urusan: ${data.isiKuasa || '-'}`, maxW);
  doc.text(kuasaBody, 20, y);
  y += kuasaBody.length * 5.8 + 5;

  const closing = doc.splitTextToSize(
    'Demikian surat kuasa ini dibuat dengan sadar tanpa paksaan dari pihak manapun untuk dapat dipergunakan sebagaimana mestinya.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.8 + 10;

  const pageWidth = doc.internal.pageSize.getWidth();
  doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, pageWidth - 78, y);
  y += 7;

  doc.text('Penerima Kuasa,', 25, y);
  doc.text('Pemberi Kuasa,', pageWidth - 78, y);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.text(data.penerimaNama || '( ........................ )', 25, y);
  doc.text(data.pemberiNama || '( ........................ )', pageWidth - 78, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (data.penerimaNip) doc.text(data.penerimaNip, 25, y + 4.5);
  if (data.pemberiNip) doc.text(data.pemberiNip, pageWidth - 78, y + 4.5);

  return finalizePdf(
    doc,
    `Surat_Kuasa_${(data.penerimaNama || 'Dokumen').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportEventAttendanceToPdf(
  config: EventAttendanceConfig,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);

  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text('DAFTAR HADIR GURU DAN PEGAWAI', pageWidth / 2, y, { align: 'center' });
  y += 7;

  doc.setFontSize(10);
  doc.text(
    `KEGIATAN : ${config.kegiatan || '_________________________________________'}`,
    pageWidth / 2,
    y,
    { align: 'center' },
  );
  y += 5;
  doc.text(
    `HARI, TANGGAL : ${config.hariTanggal || '________________'}   JAM : ${config.jam || '______'} WIB`,
    pageWidth / 2,
    y,
    { align: 'center' },
  );
  y += 4;

  const head = config.showNik
    ? [['NO', 'N A M A', 'NIK', 'N I P', 'JABATAN', 'TANDA TANGAN']]
    : [['NO', 'N A M A', 'N I P', 'JABATAN', 'TANDA TANGAN']];

  const body = config.employees.map((emp, idx) => {
    const no = String(idx + 1);
    const sigCell = {
      content: no,
      styles: { halign: ((idx + 1) % 2 === 0 ? 'center' : 'left') as 'center' | 'left' },
    };
    return config.showNik
      ? [no, emp.nama, emp.nik || '-', emp.nip || '-', emp.jabatan || '-', sigCell]
      : [no, emp.nama, emp.nip || '-', emp.jabatan || '-', sigCell];
  });

  autoTable(doc, {
    startY: y,
    head,
    body,
    theme: 'grid',
    margin: { left: 14, right: 14, top: 10, bottom: 12 },
    styles: {
      font: 'times',
      fontSize: 8.5,
      cellPadding: 1.8,
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      textColor: [15, 23, 42],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: config.showNik
      ? {
          0: { cellWidth: config.colWidths?.no ?? 9, halign: 'center' },
          1: config.colWidths?.nama ? { cellWidth: config.colWidths.nama } : {},
          2: { cellWidth: config.colWidths?.nik ?? 30, halign: 'center' },
          3: { cellWidth: config.colWidths?.nip ?? 35, halign: 'center' },
          4: { cellWidth: config.colWidths?.jabatan ?? 22, halign: 'center' },
          5: { cellWidth: config.colWidths?.ttd ?? 36 },
        }
      : {
          0: { cellWidth: config.colWidths?.no ?? 10, halign: 'center' },
          1: config.colWidths?.nama ? { cellWidth: config.colWidths.nama } : {},
          2: { cellWidth: config.colWidths?.nip ?? 40, halign: 'center' },
          3: { cellWidth: config.colWidths?.jabatan ?? 26, halign: 'center' },
          4: { cellWidth: config.colWidths?.ttd ?? 40 },
        },
  });

  const finalY = ((doc as any).lastAutoTable?.finalY || 220) + 8;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY;
  if (sigY + 30 > pageHeight) {
    addConfiguredPage(doc);
    sigY = 20;
  }

  const sigX = pageWidth - 76;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.text(`${settings.city}, ${config.tanggalTtd || '___________________'}`, sigX, sigY);
  doc.text(settings.principalTitle, sigX, sigY + 5);
  doc.setFont('times', 'bold');
  doc.text(settings.principalName, sigX, sigY + 23);
  doc.setFont('times', 'normal');
  doc.text(settings.principalNip, sigX, sigY + 28);

  return finalizePdf(
    doc,
    `Daftar_Hadir_Guru_dan_Pegawai_${settings.year}.pdf`,
    skipDownload,
  );
}

export async function exportPipKeteranganPdf(
  data: PipKeteranganData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;

  y = drawLetterTitle(doc, y, 'SURAT KETERANGAN', data.nomorSurat);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  if (data.template === 'aktivasi') {
    doc.text('Yang bertandatangan di bawah ini:', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', settings.principalName],
      ['NIP', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
      ['Jabatan', settings.principalTitle],
      ['Satuan Pendidikan', data.satuanPendidikan || settings.schoolName],
    ]);
    const intro = doc.splitTextToSize(
      `Dengan ini menerangkan bahwa nama di bawah ini adalah benar siswa ${settings.schoolName} dan yang bersangkutan sebagai penerima PIP Tahun ${data.tahunPip}:`,
      maxW,
    );
    doc.text(intro, 20, y);
    y += intro.length * 5.3 + 3;

    autoTable(doc, {
      startY: y,
      head: [
        [
          'No',
          'Nama Siswa\nTertera di SK',
          'Kls',
          'NISN',
          'Nominal',
          'No. Rekening',
          'PIP ID / Virtual Account',
        ],
      ],
      body: data.aktivasiRows.map((r, idx) => [
        String(idx + 1),
        r.nama || '-',
        r.kelas || '-',
        r.nisn || '-',
        r.nominal || '-',
        r.noRekening || '-',
        r.virtualAccount || '-',
      ]),
      theme: 'grid',
      margin: { left: 16, right: 16 },
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center' },
        2: { cellWidth: 12, halign: 'center' },
        3: { cellWidth: 23, halign: 'center' },
        4: { cellWidth: 18, halign: 'right' },
      },
    });

    y = ((doc as any).lastAutoTable?.finalY || y + 20) + 7;
    const cl = doc.splitTextToSize(
      'Demikian surat keterangan ini dibuat untuk digunakan sebagai salah satu persyaratan melakukan aktivasi rekening/pembuatan Buku Tabungan PIP di Bank Penyalur (BRI).',
      maxW,
    );
    doc.text(cl, 20, y);
    y += cl.length * 5.3 + 10;
  } else if (data.template === 'pembuatan-atm') {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', settings.principalName],
      ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
      ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
      ['Jabatan', settings.principalTitle],
      ['Unit Kerja', settings.schoolName],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Tempat, tanggal lahir', data.ttl],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Nama Orang Tua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['Kelas', data.kelas],
    ]);
    const b1 = doc.splitTextToSize(
      'Adalah benar siswa aktif pada sekolah kami serta tercatat sebagai penerima bantuan Program Indonesia Pintar (PIP) dengan data sebagai berikut:',
      maxW,
    );
    doc.text(b1, 20, y);
    y += b1.length * 5.3 + 3;
    y = drawKeyValueRows(doc, y, [
      ['Nomor KIP', data.noKip],
      ['Nama Bank Penyalur', data.namaBank],
      ['Nomor Rekening', data.noRekening],
      ['Nama Pemilik Rekening', data.namaPemilikRekening || data.nama],
    ]);
    const b2 = doc.splitTextToSize(
      'Surat keterangan ini dibuat untuk keperluan pembuatan buku rekening PIP pada bank penyalur. Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.',
      maxW,
    );
    doc.text(b2, 20, y);
    y += b2.length * 5.3 + 10;
  } else if (data.template === 'daftar-sma') {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', settings.principalName],
      ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
      ['Pangkat Gol.Ruang', settings.principalRank || 'Pembina, IV/a'],
      ['Jabatan', settings.principalTitle],
      ['Unit Kerja', settings.schoolName],
      ['NPSN', '20511931'],
      ['Kabupaten', 'Kediri'],
      ['Provinsi', 'Jawa Timur'],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['N a m a', data.nama],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Tempat dan Tanggal Lahir', data.ttl],
      ['Nama Orangtua', data.namaOrangTua],
      ['Alamat', data.alamat],
      ['Kelas', data.kelas],
      ['No. PIP', data.noKip],
      ['Asal Sekolah', settings.schoolName],
    ]);
    const b1 = doc.splitTextToSize(
      `Adalah benar peserta didik pada ${settings.schoolName} dan tercatat sebagai Penerima Program Indonesia Pintar (PIP) selama menempuh pendidikan di ${settings.schoolName}.`,
      maxW,
    );
    const b2 = doc.splitTextToSize(
      'Surat keterangan ini dibuat sebagai bukti bahwa yang bersangkutan merupakan penerima bantuan Program Indonesia Pintar (PIP) dan untuk digunakan sebagai salah satu persyaratan pendaftaran Peserta Didik Baru pada jenjang SMA/SMK.',
      maxW,
    );
    doc.text(b1, 20, y);
    y += b1.length * 5.2 + 3;
    doc.text(b2, 20, y);
    y += b2.length * 5.2 + 3;
    doc.text('Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  } else {
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', settings.principalName],
      ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
      ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
      ['Jabatan', settings.principalTitle],
      ['Unit Kerja', settings.schoolName],
    ]);
    doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Tempat, tanggal lahir', data.ttl],
      ['Nomor Induk Sekolah Nasional', data.nisn],
      ['Nama Orang Tua', data.namaOrangTua],
      ['Alamat', data.alamat],
    ]);
    const b1 = doc.splitTextToSize(
      `Adalah benar pernah menjadi peserta didik di ${settings.schoolName} dan telah dinyatakan lulus pada Tahun Ajaran ${data.tahunLulusAjaran}. Sehubungan dengan pencairan dana Program Indonesia Pintar (PIP), orang tua/wali siswa tersebut berhalangan hadir untuk melakukan pengambilan secara langsung karena berada di luar kota.`,
      maxW,
    );
    doc.text(b1, 20, y);
    y += b1.length * 5.2 + 3;
    doc.text('Oleh karena itu, pengambilan dana PIP dikuasakan/diwakilkan kepada:', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.wakilNama],
      ['Hubungan dengan Siswa', data.wakilHubungan],
      ['Alamat', data.wakilAlamat],
      ['No. KTP', data.wakilNoKtp],
    ]);
    doc.text('Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.', 20, y);
    y += 10;
  }

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  return finalizePdf(
    doc,
    `Surat_Keterangan_PIP_${(data.nama || 'Siswa').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportPipKuasaPdf(
  data: PipKuasaData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;
  let y = 20;

  if (data.template === 'penerimaan-bantuan') {
    y = await drawLetterHeader(doc, settings);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('SURAT KUASA PENERIMAAN BANTUAN PIP', pageWidth / 2, y, { align: 'center' });
    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', settings.principalName],
      ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
      ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
      ['Jabatan', settings.principalTitle],
      ['Unit Kerja', settings.schoolName],
      ['Alamat Sekolah', data.sekolahAlamat],
    ]);
    doc.text('Memberikan kuasa kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.siswaNama],
      ['Tempat, tanggal lahir', data.siswaTtl],
      ['Nomor Induk Sekolah Nasional', data.siswaNisn],
      ['Alamat', data.siswaAlamat],
      ['Asal Sekolah', settings.schoolName],
      ['Nama Wali Penerima', data.penerimaNama],
      ['No. KTP', data.penerimaNoKtp],
      ['No. Telp.', data.penerimaNoTelp],
    ]);
    const body = doc.splitTextToSize(
      `Melakukan pencairan dana secara kolektif Bantuan Sosial Program Indonesia Pintar dari Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi dan juga Kementerian Agama Tahun ${data.tahunAjaran}, dengan data rekening sebagai berikut:`,
      maxW,
    );
    doc.text(body, 20, y);
    y += body.length * 5.2 + 3;
    y = drawKeyValueRows(doc, y, [
      ['No. Rekening', data.noRekening],
      ['Atas Nama', data.atasNamaRekening],
      ['Nama Bank', data.namaBank],
    ]);
    doc.text('Demikian Surat Kuasa ini dibuat dengan sesungguhnya untuk dapat dipergunakan seperlunya.', 20, y);
    y += 10;
    doc.text('Penerima Kuasa', 25, y + 6);
    doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, pageWidth - 78, y);
    doc.text(settings.principalTitle, pageWidth - 78, y + 5.5);
    doc.text('Pemberi Kuasa', pageWidth - 78, y + 11);
    doc.setFont('helvetica', 'bold');
    doc.text(data.penerimaNama || '-', 25, y + 28);
    doc.text(settings.principalName, pageWidth - 78, y + 28);
    doc.setFont('helvetica', 'normal');
    if (settings.principalRank) doc.text(settings.principalRank, pageWidth - 78, y + 33);
    doc.text(settings.principalNip, pageWidth - 78, y + 38);
  } else if (data.template === 'orangtua') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SURAT KUASA ORANGTUA/WALI', pageWidth / 2, y, { align: 'center' });
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('Yang bertandatangan di bawah ini :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.pemberiNama],
      ['Alamat', data.pemberiAlamat],
    ]);
    doc.text('Adalah orangtua/wali dari :', 20, y);
    y += 6;
    y = drawKeyValueRows(doc, y, [
      ['Nama siswa', data.siswaNama],
      ['Kelas', data.siswaKelas],
      ['Nama Sekolah', data.sekolahNama || settings.schoolName],
      ['Alamat sekolah', data.sekolahAlamat],
    ]);
    const body = doc.splitTextToSize(
      `Menguasakan kepada ${settings.principalTitle} / bendahara ${data.sekolahNama || settings.schoolName} untuk mengambil/mencairkan dana PIP secara kolektif di lembaga penyalur.`,
      maxW,
    );
    doc.text(body, 20, y);
    y += body.length * 5.8 + 4;
    doc.text('Demikian surat kuasa ini dibuat untuk digunakan sebagaimana mestinya.', 20, y);
    y += 14;
    const sigX = pageWidth - 75;
    doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, sigX, y);
    doc.text('Orangtua / Wali,', sigX, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(data.pemberiNama || '........................', sigX, y + 26);
  } else if (data.template === 'kolektif') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SURAT KUASA', pageWidth / 2, y, { align: 'center' });
    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('Yang bertanda tangan dibawah ini:', 20, y);
    y += 4;
    autoTable(doc, {
      startY: y,
      head: [['NO', 'Nama Siswa Penerima', 'Nama Sekolah', 'Kelas', 'Tanda Tangan']],
      body: data.kolektifRows.map((r, idx) => [
        String(idx + 1),
        r.nama || '-',
        r.sekolah || settings.schoolName,
        r.kelas || '-',
        `${idx + 1}.`,
      ]),
      theme: 'grid',
      margin: { left: 20, right: 20 },
      styles: { font: 'helvetica', fontSize: 9.5, textColor: [15, 23, 42], lineColor: [30, 41, 59], lineWidth: 0.25 },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 3: { cellWidth: 18, halign: 'center' }, 4: { cellWidth: 32 } },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 20) + 6;
    doc.text('Selanjutnya disebut Pemberi Kuasa', 20, y);
    y += 6;
    doc.text('Dengan ini memberi kuasa kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.penerimaNama],
      ['Nama Sekolah', data.sekolahNama || settings.schoolName],
      ['Jabatan', data.penerimaJabatan],
      ['Alamat', data.penerimaAlamat],
      ['No. KTP', data.penerimaNoKtp],
    ]);
    doc.text('Selanjutnya disebut Penerima Kuasa', 20, y);
    y += 6;
    const body = doc.splitTextToSize(
      'Dengan surat ini, saya sebagai pihak Pemberi Kuasa, memberikan Kuasa kepada Penerima Kuasa untuk melakukan pengambilan uang secara tunai pada rekening pemanfaatan dana PIP atas nama saya. Hal-hal dan segala akibat yang disebabkan Surat Kuasa ini adalah tanggungjawab sepenuhnya Pemberi Kuasa.',
      maxW,
    );
    doc.text(body, 20, y);
    y += body.length * 5.2 + 3;
    doc.text('Demikian Surat Kuasa ini saya buat dengan kesadaran penuh dan tanpa ada paksaan dari pihak manapun dan semoga dapat digunakan sebagaimana mestinya.', 20, y);
    y += 12;
    const sigX = pageWidth - 75;
    doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, sigX, y);
    doc.text('Penerima Kuasa,', sigX, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(data.penerimaNama || '........................', sigX, y + 26);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SURAT KUASA', pageWidth / 2, y, { align: 'center' });
    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('Yang bertanda tangan dibawah ini :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.pemberiNama],
      ['Tempat Tgl Lahir', data.pemberiTtl],
      ['Alamat', data.pemberiAlamat],
      ['No. KTP', data.pemberiNoKtp],
      ['No. Telepon', data.pemberiNoTelp],
    ]);
    doc.text('Selanjutnya disebut Pemberi Kuasa', 20, y);
    y += 6;
    doc.text('Dengan ini memberi kuasa kepada :', 20, y);
    y += 5.5;
    y = drawKeyValueRows(doc, y, [
      ['Nama', data.penerimaNama],
      ['Tempat Tgl Lahir', data.penerimaTtl],
      ['Alamat', data.penerimaAlamat],
      ['No. KTP', data.penerimaNoKtp],
      ['No. Telepon', data.penerimaNoTelp],
    ]);
    doc.text('Selanjutnya disebut Penerima Kuasa', 20, y);
    y += 6;
    const b1 = doc.splitTextToSize(
      'Dengan surat ini, saya sebagai pihak Pemberi Kuasa, memberikan Kuasa kepada Penerima Kuasa untuk melakukan pengambilan uang secara tunai pada rekening PIP milik saya, dengan data-data sebagai berikut:',
      maxW,
    );
    doc.text(b1, 20, y);
    y += b1.length * 5.2 + 3;
    y = drawKeyValueRows(doc, y, [
      ['No. Rekening', data.noRekening],
      ['Atas Nama', data.atasNamaRekening],
      ['Nama Bank', data.namaBank],
    ]);
    const b2 = doc.splitTextToSize(
      'Hal-hal dan segala akibat yang disebabkan Surat Kuasa ini adalah tanggungjawab sepenuhnya Pemberi Kuasa. Demikian Surat Kuasa ini saya buat dengan kesadaran penuh dan tanpa ada paksaan dari pihak manapun dan semoga dapat digunakan sebagaimana mestinya.',
      maxW,
    );
    doc.text(b2, 20, y);
    y += b2.length * 5.2 + 10;
    doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, pageWidth - 75, y);
    y += 6;
    doc.text('Penerima Kuasa', 25, y);
    doc.text('Pemberi Kuasa', pageWidth - 75, y);
    doc.setFont('helvetica', 'bold');
    doc.text(data.penerimaNama || '........................', 25, y + 20);
    doc.text(data.pemberiNama || '........................', pageWidth - 75, y + 20);
  }

  return finalizePdf(
    doc,
    `Surat_Kuasa_PIP_${(data.penerimaNama || data.siswaNama || 'PIP').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export function exportYearlyRosterToPdf(
  tahunAjaran: string,
  students: YearlyStudent[],
  settings: AppSettings,
  skipDownload = false,
): PdfOutputResult | null {
  const doc = createConfiguredPdf();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Group students by kelas
  const groups = new Map<string, YearlyStudent[]>();
  students.forEach((s) => {
    const list = groups.get(s.kelas) || [];
    list.push(s);
    groups.set(s.kelas, list);
  });

  const sortedClasses = Array.from(groups.keys()).sort();
  if (sortedClasses.length === 0) return null;

  sortedClasses.forEach((kelas, pageIdx) => {
    if (pageIdx > 0) addConfiguredPage(doc);
    const list = groups.get(kelas) || [];
    const waliKelas = list[0]?.waliKelas || '-';
    const countL = list.filter((s) => s.lp === 'L').length;
    const countP = list.filter((s) => s.lp === 'P').length;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('DAFTAR NAMA', pageWidth / 2, 12, { align: 'center' });
    doc.text(`KELAS ${kelas}`, pageWidth / 2, 17, { align: 'center' });
    doc.text(`TAHUN AJARAN ${tahunAjaran}`, pageWidth / 2, 22, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`WALI KELAS : ${waliKelas}`, 12, 28);
    doc.text('MATA PELAJARAN : ________________________', pageWidth - 12, 28, { align: 'right' });

    const blankCols = Array(10).fill('');
    const body = list.map((s, idx) => [
      String(idx + 1),
      s.nis || '',
      s.nama,
      s.lp || '',
      ...blankCols,
      '',
    ]);

    autoTable(doc, {
      startY: 31,
      head: [
        [
          'NO',
          'NIS',
          'NAMA',
          'L/P',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          'KET',
        ],
      ],
      body,
      theme: 'grid',
      margin: { left: 12, right: 12, bottom: 10 },
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 0.9,
        lineColor: [30, 41, 59],
        lineWidth: 0.2,
        textColor: [15, 23, 42],
        valign: 'middle',
      },
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 13, halign: 'center' },
        2: { cellWidth: 56, halign: 'left' },
        3: { cellWidth: 7, halign: 'center' },
        4: { cellWidth: 8.8 },
        5: { cellWidth: 8.8 },
        6: { cellWidth: 8.8 },
        7: { cellWidth: 8.8 },
        8: { cellWidth: 8.8 },
        9: { cellWidth: 8.8 },
        10: { cellWidth: 8.8 },
        11: { cellWidth: 8.8 },
        12: { cellWidth: 8.8 },
        13: { cellWidth: 8.8 },
        14: { cellWidth: 15 },
      },
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || 220) + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`L = ${countL}    P = ${countP}    Jumlah = ${list.length}`, 12, finalY);

    const sigY = finalY + 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Mengetahui,', 16, sigY);
    doc.text(settings.principalTitle, 16, sigY + 4);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.principalName, 16, sigY + 18);
    doc.setFont('helvetica', 'normal');
    doc.text(settings.principalNip, 16, sigY + 22);

    const rightX = pageWidth - 65;
    doc.text(`${settings.city}, ........................`, rightX, sigY);
    doc.text('Guru Mata Pelajaran', rightX, sigY + 4);
    doc.text('........................................', rightX, sigY + 18);
    doc.text('NIP.', rightX, sigY + 22);
  });

  return finalizePdf(
    doc,
    `Daftar_Nama_Siswa_${tahunAjaran.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`,
    skipDownload,
  );
}

export function exportStudentDatabaseToPdf(
  students: StudentRecord[],
  settings: AppSettings,
  skipDownload = false,
): PdfOutputResult {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`DATA SISWA LENGKAP — ${settings.schoolName}`, pageWidth / 2, 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Total: ${students.length} Siswa`, pageWidth / 2, 17, { align: 'center' });

  autoTable(doc, {
    startY: 21,
    head: [
      [
        'No.',
        'Nama Siswa',
        'NIPD',
        'NISN',
        'Tempat Lahir',
        'Tanggal Lahir',
        'Alamat Lengkap',
        'Data Ayah',
        'Data Ibu',
      ],
    ],
    body: students.map((s, idx) => [
      String(idx + 1),
      s.nama.toUpperCase(),
      s.nomorInduk || '-',
      s.nisn || '-',
      s.tempatLahir || (s.ttl ? s.ttl.split(',')[0]?.trim() : '') || '-',
      s.tanggalLahir || (s.ttl && s.ttl.includes(',') ? s.ttl.split(',').slice(1).join(',').trim() : '') || '-',
      s.alamat || '-',
      [(s.namaAyah || '').toUpperCase(), s.pekerjaanAyah].filter(Boolean).join(' - ') || '-',
      [(s.namaIbu || '').toUpperCase(), s.pekerjaanIbu].filter(Boolean).join(' - ') || '-',
    ]),
    theme: 'grid',
    styles: { fontSize: 7, cellPadding: 1.5 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
  });

  return finalizePdf(
    doc,
    `Data_Siswa_Lengkap_${settings.schoolName.replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportPiketTuToPdf(
  config: PiketTuConfig,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(config.title || 'JADWAL PIKET STAFF TU', pageWidth / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFontSize(12);
  doc.text(config.subtitle || settings.schoolName, pageWidth / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(config.dateRangeLabel || '', pageWidth / 2, y, { align: 'center' });
  y += 6;

  for (const group of config.groups) {
    const body = group.members.map((m, idx) => [
      String(idx + 1),
      m.nama || '-',
      group.hariTanggal || '-',
      {
        content: String(idx + 1),
        styles: { halign: ((idx + 1) % 2 === 0 ? 'center' : 'left') as 'center' | 'left' },
      },
    ]);

    autoTable(doc, {
      startY: y,
      head: [['NO', 'NAMA', 'HARI/TANGGAL', 'TTD']],
      body,
      theme: 'grid',
      margin: { left: 20, right: 20 },
      styles: {
        font: 'helvetica',
        fontSize: 10,
        cellPadding: 2.2,
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        textColor: [15, 23, 42],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        2: { cellWidth: 52, halign: 'center' },
        3: { cellWidth: 38 },
      },
    });
    y = ((doc as any).lastAutoTable?.finalY || y + 25) + 6;
  }

  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + 34 > pageHeight - 15) {
    addConfiguredPage(doc);
    y = 24;
  }
  const sigX = pageWidth - 78;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(config.tanggalTtd || `${settings.city}, ..................`, sigX, y);
  doc.text(settings.principalTitle, sigX, y + 5.5);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.principalName, sigX, y + 24);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.principalNip, sigX, y + 29.5);

  return finalizePdf(doc, 'Jadwal_Piket_Staff_TU.pdf', skipDownload);
}

export async function exportSuratRekomendasiSiswaPdf(
  data: SuratRekomendasiSiswaData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;

  y = drawLetterTitle(doc, y, 'SURAT REKOMENDASI', data.nomorSurat);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);

  doc.text('Yang bertanda tangan di bawah ini :', 20, y);
  y += 6;
  y = drawKeyValueRows(doc, y, [
    ['Nama', data.pejabatNama],
    ['N I P', data.pejabatNip],
    ['Pangkat Gol. Ruang', data.pejabatPangkat],
    ['Jabatan', data.pejabatJabatan],
    ['Unit Kerja', data.unitKerja || settings.schoolName],
    ['Alamat Sekolah', data.alamatSekolah],
    ['Akreditasi Tapel 2025/2026', data.akreditasi],
    ['Jumlah Rombel Kelas 9 Th. 2025/2026', data.jumlahRombel],
  ]);

  doc.text('Menerangkan dengan sesungguhnya kepada :', 20, y);
  y += 6;
  y = drawKeyValueRows(doc, y, [
    ['Nama', data.nama.toUpperCase()],
    ['Tempat/Tanggal lahir', data.tempatTanggalLahir],
    ['Nomor Induk Sekolah Nasional', data.nisn],
    ['Kelas', data.kelas],
    ['Nama Orangtua', data.namaOrangTua.toUpperCase()],
    ['Alamat', data.alamat],
  ]);

  const bodyLines = doc.splitTextToSize(data.isiRekomendasi || '-', maxW);
  doc.text(bodyLines, 20, y);
  y += bodyLines.length * 5.8 + 4;

  const closeLines = doc.splitTextToSize(
    'Demikian Surat Keterangan ini dibuat untuk dipergunakan dengan semestinya.',
    maxW,
  );
  doc.text(closeLines, 20, y);
  y += closeLines.length * 5.8 + 10;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);

  return finalizePdf(
    doc,
    `Surat_Rekomendasi_${(data.nama || 'Siswa').replace(/\s+/g, '_')}.pdf`,
    skipDownload,
  );
}

export async function exportSkKepalaSekolahPdf(
  data: SkKepalaSekolahData,
  settings: AppSettings,
  skipDownload = false,
): Promise<PdfOutputResult> {
  const doc = createConfiguredPdf();
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  if (data.activeDoc === 'sk-pengangkatan') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('KEPUTUSAN', pageWidth / 2, y, { align: 'center' });
    y += 5.5;
    doc.text(`KEPALA ${settings.schoolName} KABUPATEN KEDIRI`, pageWidth / 2, y, {
      align: 'center',
    });
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`NOMOR : ${data.nomorSurat || '-'}`, pageWidth / 2, y, { align: 'center' });
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.text('TENTANG', pageWidth / 2, y, { align: 'center' });
    y += 5.5;
    doc.text(data.tentang, pageWidth / 2, y, { align: 'center' });
    y += 5.5;
    doc.text(`${settings.schoolName} KABUPATEN KEDIRI`, pageWidth / 2, y, { align: 'center' });
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.text('Menimbang :', 20, y);
    const menLines = doc.splitTextToSize(data.menimbang || '-', pageWidth - 65);
    doc.text(menLines, 48, y);
    y += menLines.length * 5.2 + 3;

    doc.text('Mengingat :', 20, y);
    const mengLines = doc.splitTextToSize(data.mengingat || '-', pageWidth - 65);
    doc.text(mengLines, 48, y);
    y += mengLines.length * 5.2 + 5;

    doc.setFont('helvetica', 'bold');
    doc.text('MEMUTUSKAN', pageWidth / 2, y, { align: 'center' });
    y += 6;
    doc.setFont('helvetica', 'normal');

    y = drawKeyValueRows(doc, y, [
      ['Nama', data.nama],
      ['Tempat, tanggal lahir', data.ttl],
      ['Pendidikan / Jurusan', data.pendidikan],
      ['Alamat', data.alamat],
    ]);

    const diktumRows: Array<[string, string]> = [
      ['Menetapkan', data.menetapkan],
      ['KESATU', data.kesatu],
      ['KEDUA', data.kedua],
      ['KETIGA', data.ketiga],
      ['KEEMPAT', data.keempat],
    ];
    for (const [label, val] of diktumRows) {
      if (y > doc.internal.pageSize.getHeight() - 35) {
        addConfiguredPage(doc);
        y = 22;
      }
      doc.setFont('helvetica', 'bold');
      doc.text(`${label} :`, 20, y);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(val || '-', pageWidth - 65);
      doc.text(lines, 48, y);
      y += lines.length * 5.2 + 2;
    }

    y += 4;
    if (y + 38 > doc.internal.pageSize.getHeight() - 15) {
      addConfiguredPage(doc);
      y = 24;
    }
    const sigX = pageWidth - 82;
    doc.text(`Ditetapkan di : ${data.ditetapkanDi || settings.city}`, sigX, y);
    doc.text(`pada tanggal : ${formatIndoDate(data.tanggalSurat)}`, sigX, y + 5.2);
    doc.setFont('helvetica', 'bold');
    doc.text(`KEPALA ${settings.schoolName}`, sigX, y + 11);
    doc.text(settings.principalName, sigX, y + 29);
    doc.setFont('helvetica', 'normal');
    if (settings.principalRank) doc.text(settings.principalRank, sigX, y + 34);
    doc.text(settings.principalNip, sigX, y + 39);

    return finalizePdf(
      doc,
      `SK_Kepala_Sekolah_${(data.nama || 'PTT').replace(/\s+/g, '_')}.pdf`,
      skipDownload,
    );
  }

  if (data.activeDoc === 'daftar-urut-nip') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('DAFTAR URUT NIP DARI DINAS', pageWidth / 2, y, { align: 'center' });
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [['NO.', 'N A M A', 'N I P']],
      body: (data.daftarUrutRows || []).map((r, idx) => [
        `${idx + 1}.`,
        r.nama || '-',
        r.nip || '-',
      ]),
      theme: 'grid',
      margin: { left: 20, right: 20 },
      styles: {
        font: 'helvetica',
        fontSize: 10.5,
        cellPadding: 2.2,
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        textColor: [15, 23, 42],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 14, halign: 'center' },
        2: { cellWidth: 48, halign: 'center' },
      },
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || y + 30) + 10;
    let sigY = finalY;
    if (sigY + 32 > doc.internal.pageSize.getHeight() - 15) {
      addConfiguredPage(doc);
      sigY = 24;
    }
    const sigX = pageWidth - 78;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(`${settings.principalTitle},`, sigX, sigY);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.principalName, sigX, sigY + 19);
    doc.setFont('helvetica', 'normal');
    if (settings.principalRank) doc.text(settings.principalRank, sigX, sigY + 24);
    doc.text(settings.principalNip, sigX, sigY + 29);

    return finalizePdf(doc, 'Daftar_Urut_NIP_PTT_SMPN4_Pare.pdf', skipDownload);
  }

  // Lampiran Rincian Tugas Pegawai Tetap dan Tidak Tetap
  const lampiranX = pageWidth / 2 - 4;
  const lampiranColonX = lampiranX + 20;
  const lampiranValX = lampiranColonX + 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Lampiran', lampiranX, y);
  doc.text(':', lampiranColonX, y);
  doc.text(`SK Kepala ${settings.schoolName}`, lampiranValX, y);
  y += 5.2;
  doc.text('Nomor', lampiranX, y);
  doc.text(':', lampiranColonX, y);
  doc.text(data.lampiranNomor || '-', lampiranValX, y);
  y += 5.2;
  doc.text('Tanggal', lampiranX, y);
  doc.text(':', lampiranColonX, y);
  doc.text(data.lampiranTanggal || '-', lampiranValX, y);
  y += 5.5;
  const tLines = doc.splitTextToSize(data.lampiranTentang, pageWidth - lampiranX - 15);
  doc.text(tLines, lampiranX, y);
  y += tLines.length * 5.2 + 4;

  autoTable(doc, {
    startY: y,
    head: [['NO', 'N A M A', 'N I P', 'PENDIDIKAN', 'JBT', 'T M T', 'TUGAS YANG DIBERIKAN']],
    body: data.rincianRows.map((r, idx) => [
      `${idx + 1}.`,
      r.nama,
      r.nip || '-',
      r.pendidikan || '-',
      r.jabatan || '-',
      r.tmt || '-',
      r.tugas || '-',
    ]),
    theme: 'grid',
    margin: { left: 15, right: 15 },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 1.6,
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      textColor: [15, 23, 42],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 32 },
      2: { cellWidth: 26, halign: 'center' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 16, halign: 'center' },
      5: { cellWidth: 20, halign: 'center' },
      6: { valign: 'top' },
    },
  });

  const finalY = ((doc as any).lastAutoTable?.finalY || y + 30) + 8;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY;
  if (sigY + 32 > pageHeight - 15) {
    addConfiguredPage(doc);
    sigY = 24;
  }
  const sigX = pageWidth - 78;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`${settings.principalTitle},`, sigX, sigY);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.principalName, sigX, sigY + 19);
  doc.setFont('helvetica', 'normal');
  if (settings.principalRank) doc.text(settings.principalRank, sigX, sigY + 24);
  doc.text(settings.principalNip, sigX, sigY + 29);

  return finalizePdf(doc, 'Lampiran_Rincian_Tugas_PTT_SMPN4_Pare.pdf', skipDownload);
}
