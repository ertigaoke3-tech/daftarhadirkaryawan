import { MenuKey } from '../types';

export interface ParsedLetterSample {
  rawText: string;
  lines: string[];
  extracted: Record<string, string>;
}

async function inflateDeflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  await writer.write(copy);
  await writer.close();
  const out = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(out);
}

async function extractDocxXml(buffer: ArrayBuffer): Promise<string | null> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const flags = view.getUint16(offset + 6, true);
    const method = view.getUint16(offset + 8, true);
    let compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = new TextDecoder('utf-8').decode(bytes.slice(nameStart, nameStart + nameLen));

    if ((flags & 0x08) !== 0 && compSize === 0) {
      let scan = dataStart;
      while (scan + 4 <= bytes.length) {
        if (view.getUint32(scan, true) === 0x08074b50) {
          compSize = view.getUint32(scan + 8, true);
          break;
        }
        if (view.getUint32(scan, true) === 0x04034b50 || view.getUint32(scan, true) === 0x02014b50) {
          compSize = scan - dataStart;
          break;
        }
        scan++;
      }
    }

    const dataEnd = Math.min(bytes.length, dataStart + compSize);
    if (fileName === 'word/document.xml') {
      const slice = bytes.slice(dataStart, dataEnd);
      const rawBytes = method === 8 ? await inflateDeflateRaw(slice) : slice;
      return new TextDecoder('utf-8').decode(rawBytes);
    }

    let nextOffset = dataEnd;
    if ((flags & 0x08) !== 0 && nextOffset + 4 <= bytes.length && view.getUint32(nextOffset, true) === 0x08074b50) {
      nextOffset += 16;
    }
    if (nextOffset <= offset) break;
    offset = nextOffset;
  }

  return null;
}

function xmlToParagraphLines(xmlText: string): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('w:p'));
  const lines: string[] = [];

  for (const p of paragraphs) {
    const texts = Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '');
    const joined = texts.join('').replace(/\s+/g, ' ').trim();
    if (joined) lines.push(joined);
  }
  return lines;
}

function extractLegacyDocLines(buffer: ArrayBuffer): string[] {
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('latin1');
  const raw = decoder.decode(bytes);
  const matches = raw.match(/[A-Za-z0-9.,:/()\-\s]{6,}/g) || [];
  return matches
    .map((m) => m.replace(/\s+/g, ' ').trim())
    .filter((m) => m.length >= 6 && !/^[0-9\s.,:-]+$/.test(m) && !m.includes('Microsoft Word'));
}

function extractField(lines: string[], labelPattern: RegExp): string {
  for (const line of lines) {
    const m = line.match(labelPattern);
    if (m && m[1]) {
      return m[1].trim();
    }
  }
  return '';
}

export async function parseLetterSampleFile(
  file: File,
  menu: MenuKey,
): Promise<ParsedLetterSample> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();
  let lines: string[] = [];

  if (lower.endsWith('.docx')) {
    const xml = await extractDocxXml(buffer);
    if (xml) {
      lines = xmlToParagraphLines(xml);
    }
  } else if (lower.endsWith('.doc')) {
    lines = extractLegacyDocLines(buffer);
  } else {
    const text = new TextDecoder('utf-8').decode(buffer);
    lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  const rawText = lines.join('\n');
  const extracted: Record<string, string> = {};

  const nomor = extractField(lines, /^(?:no\.?|nomor)\s*:\s*(.+)$/i);
  if (nomor) extracted.nomorSurat = nomor;

  const nama = extractField(lines, /^n\s*a\s*m\s*a\s*:\s*(.+)$/i);
  if (nama) extracted.nama = nama;

  const nip = extractField(lines, /^n\s*i\s*p\s*:\s*(.+)$/i);
  if (nip) extracted.nip = nip;

  const nisn = extractField(lines, /^(?:n\s*i\s*s\s*n|nomor\s+induk\s+sekolah\s+nasional)\s*:\s*(.+)$/i);
  if (nisn) extracted.nisn = nisn;

  const pangkat = extractField(lines, /^pangkat\s*(?:\/|\s*,)?\s*gol\.?\s*ruang\s*:\s*(.+)$/i);
  if (pangkat) extracted.pangkatGolongan = pangkat;

  const jabatan = extractField(lines, /^jabatan\s*:\s*(.+)$/i);
  if (jabatan) extracted.jabatan = jabatan;

  const unitKerja = extractField(lines, /^unit\s*kerja\s*:\s*(.+)$/i);
  if (unitKerja) extracted.unitKerja = unitKerja;

  const hariTanggal = extractField(lines, /^hari\s*\/?\s*tanggal\s*:\s*(.+)$/i);
  if (hariTanggal) extracted.hariTanggal = hariTanggal;

  const jam = extractField(lines, /^(?:jam|waktu|pukul)\s*:\s*(.+)$/i);
  if (jam) extracted.jam = jam;

  const tempat = extractField(lines, /^tempat\s*:\s*(.+)$/i);
  if (tempat) extracted.tempat = tempat;

  const ttl = extractField(lines, /^tempat(?:\s*,|\s+dan)?\s*t(?:ang)?g(?:a)?l\s*lahir\s*:\s*(.+)$/i);
  if (ttl) extracted.ttl = ttl;

  const alamat = extractField(lines, /^alamat\s*:\s*(.+)$/i);
  if (alamat) extracted.alamat = alamat;

  const kelas = extractField(lines, /^kelas\s*:\s*(.+)$/i);
  if (kelas) extracted.kelas = kelas;

  const dasarLine = lines.find((l) => /^berdasarkan\b/i.test(l));
  if (dasarLine) extracted.dasarSurat = dasarLine;

  if (menu.includes('tugas')) {
    const tugasLine = lines.find((l) => /^1\.\s*(.+)/.test(l));
    if (tugasLine) extracted.tugas = tugasLine.replace(/^1\.\s*/, '').trim();
  }

  if (menu.includes('keterangan')) {
    const bodyCandidates = lines.filter(
      (l) =>
        l.length > 45 &&
        !/^(pemerintah|dinas|smp|jalan|nss|website|surat|nomor|yang bertanda|menerangkan|demikian)/i.test(
          l,
        ),
    );
    if (bodyCandidates.length > 0) {
      extracted.isiKeterangan = bodyCandidates.join('\n');
    }
  }

  if (menu.includes('kuasa')) {
    const kuasaCandidates = lines.filter(
      (l) =>
        l.length > 40 &&
        /kuasa|mengambil|mencairkan|pengurusan|mewakili/i.test(l) &&
        !/^demikian/i.test(l),
    );
    if (kuasaCandidates.length > 0) {
      extracted.isiKuasa = kuasaCandidates.join(' ');
    }
  }

  if (menu === 'surat-pengantar') {
    const ythLine = lines.find((l) => /^yth\.?\s*/i.test(l));
    if (ythLine) extracted.kepadaYth = ythLine.replace(/^yth\.?\s*/i, '').trim();
    const uraianLine = lines.find((l) => /^1\.\s*/.test(l) || /mengirimkan|usul|berkas/i.test(l));
    if (uraianLine) extracted.uraian = uraianLine.replace(/^1\.\s*/, '').trim();
  }

  return { rawText, lines, extracted };
}
