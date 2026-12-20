import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AppSettings,
  AppState,
  CategoryGroup,
  EventAttendanceConfig,
  PeriodKey,
  SppdData,
  SuratKeteranganGuruData,
  SuratKeteranganSiswaData,
  SuratKuasaData,
  SuratPengantarData,
  SuratTugasGuruData,
  SuratTugasSiswaData,
} from '../types';
import {
  BULAN_INDONESIA,
  getHolidayReason,
  getMonthName,
  getPeriodDays,
  getPeriodEndDate,
} from './dateUtils';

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
    doc.addPage('a4', 'landscape');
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
    doc.addPage('a4', 'landscape');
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

export function exportCategoryToPdf(category: CategoryGroup, state: AppState) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const { month, year } = state.settings;
  appendAttendancePeriodToDoc(doc, category, state, '1-11', true);
  appendAttendancePeriodToDoc(doc, category, state, '12-22', false);
  appendAttendancePeriodToDoc(doc, category, state, '23-end', false);
  doc.save(`Daftar_Hadir_${category.label.replace(/\s+/g, '_')}_${getMonthName(month)}_${year}.pdf`);
}

export function exportAllCategoriesToPdf(state: AppState) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const { month, year } = state.settings;
  let first = true;
  for (const cat of state.categories) {
    for (const p of ['1-11', '12-22', '23-end'] as PeriodKey[]) {
      appendAttendancePeriodToDoc(doc, cat, state, p, first);
      first = false;
    }
  }
  doc.save(`Daftar_Hadir_Lengkap_${getMonthName(month)}_${year}.pdf`);
}

async function drawLetterHeader(
  doc: jsPDF,
  settings: AppSettings,
  logoVariant: 'school' | 'kediri' = 'school',
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logo = await getLogoDataUrl(logoVariant);
  if (logo) {
    doc.addImage(logo, logoVariant === 'kediri' ? 'PNG' : 'JPEG', 18, 12, 22, 22);
  }

  const centerX = pageWidth / 2 + 6;
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text(settings.schoolHeaderLine1, centerX, 16, { align: 'center' });
  doc.setFontSize(13);
  doc.text(settings.schoolHeaderLine2, centerX, 21.5, { align: 'center' });
  doc.setFontSize(15);
  doc.text(settings.schoolName, centerX, 27.5, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.text(settings.schoolAddress, centerX, 32.5, { align: 'center' });
  doc.text(settings.schoolContact, centerX, 36.5, { align: 'center' });

  doc.setLineWidth(0.9);
  doc.line(18, 39.5, pageWidth - 18, 39.5);
  doc.setLineWidth(0.3);
  doc.line(18, 40.7, pageWidth - 18, 40.7);

  return 48;
}

function drawLetterTitle(doc: jsPDF, y: number, title: string, nomorSurat: string): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text(title, pageWidth / 2, y, { align: 'center' });
  const textWidth = doc.getTextWidth(title);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - textWidth / 2, y + 1, pageWidth / 2 + textWidth / 2, y + 1);

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`Nomor : ${nomorSurat || '-'}`, pageWidth / 2, y + 6.5, { align: 'center' });
  return y + 16;
}

function drawKeyValueRows(
  doc: jsPDF,
  startY: number,
  rows: Array<[string, string]>,
  labelX = 28,
  colonX = 76,
  valueX = 80,
): number {
  const maxWidth = doc.internal.pageSize.getWidth() - valueX - 20;
  let y = startY;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  rows.forEach(([label, val]) => {
    doc.text(label, labelX, y);
    doc.text(':', colonX, y);
    const lines = doc.splitTextToSize(val || '-', maxWidth);
    doc.text(lines, valueX, y);
    y += Math.max(1, lines.length) * 5.8 + 0.7;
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
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`Dikeluarkan di : ${settings.city}`, sigX, y);
  doc.text(`Pada tanggal   : ${formatIndoDate(tanggalSurat)}`, sigX, y + 5.5);
  doc.text(settings.principalTitle, sigX, y + 12);

  doc.setFont('times', 'bold');
  doc.text(settings.principalName, sigX, y + 34);
  doc.setFont('times', 'normal');
  doc.text(settings.principalNip, sigX, y + 39.5);
}

export async function exportSuratKeteranganGuruPdf(
  data: SuratKeteranganGuruData,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings, 'kediri');
  y = drawLetterTitle(doc, y, 'SURAT KETERANGAN', data.nomorSurat);

  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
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

  doc.setFont('times', data.boldBody ? 'bold' : 'normal');
  const bodyLines = doc.splitTextToSize(data.isiKeterangan || '-', maxW);
  if (data.centerBody) {
    doc.text(bodyLines, pageWidth / 2, y, { align: 'center' });
  } else {
    doc.text(bodyLines, 20, y);
  }
  y += bodyLines.length * 5.8 + 5;

  doc.setFont('times', 'normal');
  const closing = doc.splitTextToSize(
    'Demikian Surat Keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.8 + 10;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  doc.save(`Surat_Keterangan_${(data.nama || 'Guru').replace(/\s+/g, '_')}.pdf`);
}

export async function exportSuratTugasGuruPdf(
  data: SuratTugasGuruData,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings, 'kediri');
  y = drawLetterTitle(doc, y, 'SURAT PERINTAH TUGAS', data.nomorSurat);

  const pageWidth = doc.internal.pageSize.getWidth();
  const maxW = pageWidth - 40;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);

  if (data.dasarSurat.trim()) {
    doc.text('Dasar :', 20, y);
    y += 5.5;
    const dasar = doc.splitTextToSize(data.dasarSurat, maxW - 10);
    doc.text(dasar, 28, y);
    y += dasar.length * 5.5 + 4;
  }

  const intro = doc.splitTextToSize(
    `Yang bertanda tangan di bawah ini Kepala ${settings.schoolName} Kabupaten Kediri, dengan ini memberi tugas kepada :`,
    maxW,
  );
  doc.text(intro, 20, y);
  y += intro.length * 5.5 + 4;

  data.teachers.forEach((t) => {
    y = drawKeyValueRows(doc, y, [
      ['N a m a', t.nama],
      ['N I P', t.nip || '-'],
      ['Pangkat/Gol.Ruang', t.pangkatGolongan || '-'],
      ['Jabatan', t.jabatan || '-'],
    ]);
  });

  y = drawKeyValueRows(doc, y - 2, [['Unit kerja', data.unitKerja || settings.schoolName]]);

  doc.setFont('times', 'bold');
  doc.text('U n t u k :', 20, y);
  y += 6;

  doc.setFont('times', data.boldTugas ? 'bold' : 'normal');
  const tugasLines = doc.splitTextToSize(`1. ${data.tugas || '-'}`, maxW - 6);
  if (data.centerTugas) {
    doc.text(tugasLines, pageWidth / 2, y, { align: 'center' });
  } else {
    doc.text(tugasLines, 24, y);
  }
  y += tugasLines.length * 5.5 + 2;

  doc.setFont('times', 'normal');
  y = drawKeyValueRows(
    doc,
    y,
    [
      ['Hari / Tanggal', data.hariTanggal],
      ['Jam', data.jam],
      ['Tempat', data.tempat],
    ],
    28,
    68,
    72,
  );

  doc.text('2. Melaksanakan tugas ini dengan penuh tanggung jawab', 24, y);
  y += 5.5;
  doc.text('3. Melaporkan Hasil Kegiatan', 24, y);
  y += 8;

  const closing = doc.splitTextToSize(
    'Demikian Surat Tugas ini dibuat untuk dilaksanakan dan dipergunakan sebagaimana mestinya. Apabila dikemudian hari terdapat kekeliruan dalam Surat ini, akan diadakan perbaikan.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.5 + 8;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  doc.save(`Surat_Tugas_${(data.teachers[0]?.nama || 'Guru').replace(/\s+/g, '_')}.pdf`);
}

export async function exportSuratPengantarPdf(
  data: SuratPengantarData,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`${settings.city}, ${formatIndoDate(data.tanggalSurat)}`, pageWidth - 78, y);
  y += 6;

  doc.text('Kepada :', 115, y);
  y += 5.5;
  doc.text(`Yth. ${data.kepadaYth}`, 115, y);
  y += 5.5;
  if (data.tujuanAlamat) {
    const addr = doc.splitTextToSize(data.tujuanAlamat, 75);
    doc.text(addr, 115, y);
    y += addr.length * 5.5;
  }
  doc.text('Di -', 115, y);
  y += 5.5;
  doc.text(`      ${data.tujuanKota}`, 115, y);
  y += 10;

  y = drawLetterTitle(doc, y, 'S U R A T - P E N G A N T A R', data.nomorSurat);

  autoTable(doc, {
    startY: y,
    head: [['No.', 'URAIAN', 'JUMLAH', 'KETERANGAN']],
    body: data.rows.map((r, idx) => [`${idx + 1}.`, r.uraian || '-', r.jumlah || '-', r.keterangan || '-']),
    theme: 'grid',
    margin: { left: 18, right: 18 },
    styles: {
      font: 'times',
      fontSize: 10.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      valign: 'top',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 32, halign: 'center' },
      3: { cellWidth: 42 },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 30) + 8;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text('Dikirim dengan hormat, Terimakasih.', 20, y);
  y += 10;

  doc.text('Diterima Tgl ____________________', 20, y);
  doc.text('Mengetahui,', pageWidth - 78, y);
  y += 5.5;
  doc.text('Yang Menerima,', 20, y);
  doc.text(settings.principalTitle, pageWidth - 78, y);

  y += 22;
  doc.text('_______________________', 20, y);
  doc.setFont('times', 'bold');
  doc.text(settings.principalName, pageWidth - 78, y);
  doc.setFont('times', 'normal');
  doc.text(settings.principalNip, pageWidth - 78, y + 5);

  doc.save(`Surat_Pengantar_${data.tanggalSurat || 'dokumen'}.pdf`);
}

export async function exportSppdPdf(data: SppdData, settings: AppSettings) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('times', 'bold');
  doc.setFontSize(13);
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
      font: 'times',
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
  doc.setFont('times', 'italic');
  doc.setFontSize(8.5);
  doc.text('*) Coret yang tidak perlu', 16, y);
  y += 6;

  drawPrincipalSignature(doc, y, settings, data.tanggalDikeluarkan);

  // Page 2: SPPD Back Sheet
  doc.addPage('a4', 'portrait');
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
      font: 'times',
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

  doc.save(`SPPD_${(data.namaPegawai || 'Pegawai').replace(/\s+/g, '_')}.pdf`);
}

export async function exportSuratTugasSiswaPdf(
  data: SuratTugasSiswaData,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings, 'kediri');
  y = drawLetterTitle(doc, y, 'SURAT TUGAS SISWA', data.nomorSurat);

  const maxW = doc.internal.pageSize.getWidth() - 40;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);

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
      font: 'times',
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
  doc.save(`Surat_Tugas_Siswa_${data.tanggalSurat || 'dokumen'}.pdf`);
}

export async function exportSuratKeteranganSiswaPdf(
  data: SuratKeteranganSiswaData,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings, 'kediri');
  y = drawLetterTitle(doc, y, 'SURAT KETERANGAN SISWA', data.nomorSurat);

  const maxW = doc.internal.pageSize.getWidth() - 40;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  const intro = doc.splitTextToSize(
    `Yang bertanda tangan di bawah ini Kepala ${settings.schoolName}, Kabupaten Kediri, menerangkan dengan sesungguhnya bahwa:`,
    maxW,
  );
  doc.text(intro, 20, y);
  y += intro.length * 5.8 + 4;

  y = drawKeyValueRows(doc, y, [
    ['Nama Lengkap', data.nama],
    ['NISN', data.nisn || '-'],
    ['Tempat / Tgl. Lahir', data.tempatTanggalLahir || '-'],
    ['Jenis Kelamin', data.jenisKelamin],
    ['Kelas', data.kelas],
    ['Nama Orang Tua / Wali', data.namaOrangTua || '-'],
    ['Alamat', data.alamat || '-'],
  ]);

  const bodyText = doc.splitTextToSize(
    `Adalah benar-benar siswa aktif yang terdaftar di ${settings.schoolName} pada tahun pelajaran berjalan. Surat keterangan ini dibuat untuk keperluan: ${data.keperluan || '-'}.`,
    maxW,
  );
  doc.text(bodyText, 20, y);
  y += bodyText.length * 5.8 + 5;

  const closing = doc.splitTextToSize(
    'Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.',
    maxW,
  );
  doc.text(closing, 20, y);
  y += closing.length * 5.8 + 12;

  drawPrincipalSignature(doc, y, settings, data.tanggalSurat);
  doc.save(`Surat_Keterangan_Siswa_${(data.nama || 'Siswa').replace(/\s+/g, '_')}.pdf`);
}

export async function exportSuratKuasaPdf(data: SuratKuasaData, settings: AppSettings) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = await drawLetterHeader(doc, settings);
  y = drawLetterTitle(doc, y, 'SURAT KUASA', data.nomorSurat);

  const maxW = doc.internal.pageSize.getWidth() - 40;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text('Yang bertanda tangan di bawah ini:', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama', data.pemberiNama],
    ['NIP / Identitas', data.pemberiNip || '-'],
    ['Jabatan', data.pemberiJabatan],
    ['Alamat', data.pemberiAlamat],
  ]);

  doc.setFont('times', 'italic');
  doc.text('Selanjutnya disebut sebagai PIHAK PERTAMA (Pemberi Kuasa).', 20, y);
  y += 7;

  doc.setFont('times', 'normal');
  doc.text('Dengan ini memberikan kuasa penuh kepada:', 20, y);
  y += 6;

  y = drawKeyValueRows(doc, y, [
    ['Nama', data.penerimaNama],
    ['NIP / Identitas', data.penerimaNip || '-'],
    ['Jabatan', data.penerimaJabatan],
    ['Alamat', data.penerimaAlamat],
  ]);

  doc.setFont('times', 'italic');
  doc.text('Selanjutnya disebut sebagai PIHAK KEDUA (Penerima Kuasa).', 20, y);
  y += 8;

  doc.setFont('times', 'normal');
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
  doc.setFont('times', 'bold');
  doc.text(data.penerimaNama || '( ........................ )', 25, y);
  doc.text(data.pemberiNama || '( ........................ )', pageWidth - 78, y);

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  if (data.penerimaNip) doc.text(data.penerimaNip, 25, y + 4.5);
  if (data.pemberiNip) doc.text(data.pemberiNip, pageWidth - 78, y + 4.5);

  doc.save(`Surat_Kuasa_${(data.penerimaNama || 'Dokumen').replace(/\s+/g, '_')}.pdf`);
}

export async function exportEventAttendanceToPdf(
  config: EventAttendanceConfig,
  settings: AppSettings,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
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
    return config.showNik
      ? [no, emp.nama, emp.nik || '-', emp.nip || '-', emp.jabatan || '-', no]
      : [no, emp.nama, emp.nip || '-', emp.jabatan || '-', no];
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
          0: { cellWidth: 9, halign: 'center' },
          2: { cellWidth: 30, halign: 'center' },
          3: { cellWidth: 35, halign: 'center' },
          4: { cellWidth: 24, halign: 'center' },
          5: { cellWidth: 28, halign: 'left' },
        }
      : {
          0: { cellWidth: 10, halign: 'center' },
          2: { cellWidth: 40, halign: 'center' },
          3: { cellWidth: 28, halign: 'center' },
          4: { cellWidth: 32, halign: 'left' },
        },
  });

  const finalY = ((doc as any).lastAutoTable?.finalY || 220) + 8;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY;
  if (sigY + 30 > pageHeight) {
    doc.addPage('a4', 'portrait');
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

  doc.save(`Daftar_Hadir_Guru_dan_Pegawai_${settings.year}.pdf`);
}
