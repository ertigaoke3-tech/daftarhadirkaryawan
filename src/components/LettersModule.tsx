import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  Bold,
  Download,
  FileDown,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CategoryGroup,
  LetterSampleRecord,
  MenuKey,
  PipKeteranganData,
  PipKuasaData,
  SppdData,
  SkKepalaSekolahData,
  StudentDatabaseState,
  StudentLetterTemplate,
  StudentRecord,
  SuratKeteranganGuruData,
  SuratKeteranganSiswaData,
  SuratRekomendasiSiswaData,
  SuratKuasaData,
  SuratPengantarData,
  SuratTugasGuruData,
  SuratTugasSiswaData,
} from '../types';
import { BULAN_INDONESIA } from '../utils/dateUtils';
import {
  exportPipKeteranganPdf,
  exportPipKuasaPdf,
  exportSppdPdf,
  exportSkKepalaSekolahPdf,
  exportSuratKeteranganGuruPdf,
  exportSuratKeteranganSiswaPdf,
  exportSuratRekomendasiSiswaPdf,
  exportSuratKuasaPdf,
  exportSuratPengantarPdf,
  exportSuratTugasGuruPdf,
  exportSuratTugasSiswaPdf,
} from '../utils/pdfExport';
import {
  PipKeteranganForm,
  PipKeteranganPreview,
  PipKuasaForm,
  PipKuasaPreview,
} from './PipLettersSection';
import { PrintPageConfig, triggerBrowserPrint } from '../utils/printConfig';
import { PrintOptionsSelector } from './PrintOptionsSelector';
import { FormattedNomorSurat, toggleBoldSelection } from '../utils/letterTextFormat';
import { setArchiveSnapshotGenerator } from '../utils/archiveRegistry';
import { parseLetterSampleFile } from '../utils/letterSampleParser';
import { downloadFileItem, uploadRemoteFile } from '../utils/fileSync';

export type LetterMenuKey = Exclude<
  MenuKey,
  | 'home'
  | 'daftar-hadir'
  | 'daftar-hari-guru'
  | 'file-guru'
  | 'jadwal-piket-tu'
  | 'data-siswa-lengkap'
  | 'data-siswa-pertahun'
  | 'arsip'
>;

interface LettersModuleProps {
  menu: LetterMenuKey;
  settings: AppSettings;
  categories: CategoryGroup[];
  studentDatabase?: StudentDatabaseState;
  letterSamples?: Partial<Record<MenuKey, LetterSampleRecord>>;
  editMode: boolean;
  onUpdateSettings: (next: AppSettings) => void;
  onSaveLetterSample?: (menu: LetterMenuKey, sample: LetterSampleRecord | undefined) => void;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatIndoDatePreview(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthName = BULAN_INDONESIA[Number(parts[1]) - 1] || '';
  const cap = monthName.charAt(0).toUpperCase() + monthName.slice(1).toLowerCase();
  return `${Number(parts[2])} ${cap} ${parts[0]}`;
}

const DEFAULT_TIDAK_ADA_SKHU =
  'Bahwa pada tahun Ajaran 2021/2022 Pemerintah meniadakan Ujian Nasional bagi seluruh pelajar baik SD,SMP,SMA dikarenakan Pandemi COVID-19. Karena hal tersebut Pemerintah tidak menerbitkan Surat Keterangan Hasil Ujian Nasional (SKHUN), Pemerintah hanya menerbitkan Ijazah dan Pihak Sekolah hanya menerbitkan Surat Keterangan Lulus (SKL).';

const MENU_TITLES: Record<LetterMenuKey, string> = {
  'surat-keterangan-guru': 'Surat Keterangan Guru & Karyawan',
  'surat-tugas-guru': 'Surat Tugas Guru & Karyawan',
  'surat-pengantar': 'Surat Pengantar',
  sppd: 'SPPD (Surat Perintah Perjalanan Dinas)',
  'surat-kuasa': 'Surat Kuasa Guru & Karyawan',
  'sk-kepala-sekolah': 'Surat Keputusan Kepala Sekolah',
  'surat-tugas-siswa': 'Surat Tugas Siswa',
  'surat-keterangan-siswa': 'Surat Keterangan Siswa',
  'surat-rekomendasi-siswa': 'Surat Rekomendasi Sekolah',
  'surat-keterangan-pip': 'Surat Keterangan PIP',
  'surat-kuasa-pip': 'Surat Kuasa PIP',
};

export const LettersModule: React.FC<LettersModuleProps> = ({
  menu,
  settings,
  categories,
  studentDatabase,
  letterSamples,
  editMode,
  onUpdateSettings,
  onSaveLetterSample,
}) => {
  const allEmployees = useMemo(
    () => categories.flatMap((c) => c.employees),
    [categories],
  );

  const [exporting, setExporting] = useState(false);
  const [sampleNotice, setSampleNotice] = useState<string | null>(null);
  const [uploadingSample, setUploadingSample] = useState(false);
  const appliedSampleIdRef = useRef<Record<string, string>>({});

  const [skGuru, setSkGuru] = useState<SuratKeteranganGuruData>({
    nomorSurat: '425 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    pejabatNama: settings.principalName,
    pejabatNip: settings.principalNip.replace(/^NIP\.?\s*/i, ''),
    pejabatPangkat: 'Pembina, IV/a',
    pejabatJabatan: settings.principalTitle,
    nama: allEmployees[5]?.nama || 'LILIS ISROTUL NUR AFIDAH, S.Pd',
    nip: (allEmployees[5]?.nip || '19710414 199802 2 004').replace(/^NIP\.?\s*/i, ''),
    pangkatGolongan: 'Pembina Utama Muda / IV/c',
    jabatan: 'Guru Ahli Madya',
    unitKerja: settings.schoolName,
    isiKeterangan:
      'Adalah benar-benar Guru / Pegawai yang aktif bertugas di SMP Negeri 4 Pare. Demikian keterangan ini diberikan untuk keperluan administrasi sebagaimana mestinya.',
    boldBody: false,
    centerBody: false,
  });

  const [stGuru, setStGuru] = useState<SuratTugasGuruData>({
    nomorSurat: '800 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    dasarSurat:
      'Berdasarkan Surat Tugas dari DINAS PENDIDIKAN dengan Nomor : 005/ 6897 /418.20/2026. Tanggal 20 November 2026 tentang Undangan Rekonsiliasi Gaji Lembaga SMPN dan SD di Kecamatan Tahun 2026.',
    teachers: [
      {
        id: 't-1',
        nama: allEmployees[5]?.nama || 'Lilis Isrotul Nur Afidah, S.Pd.',
        nip: (allEmployees[5]?.nip || '19710414 199802 2 004').replace(/^NIP\.?\s*/i, ''),
        pangkatGolongan: 'Pembina Utama Muda / IV/c',
        jabatan: 'Guru Ahli Madya',
      },
    ],
    unitKerja: settings.schoolName,
    tugas: 'Melaksanakan Undangan Rekonsiliasi Gaji Lembaga SMPN dan SD di Kecamatan Tahun 2026.',
    hariTanggal: 'Selasa, 24 November 2026',
    jam: '09.00 WIB s/d selesai',
    tempat: 'Ruang Sub Bag Keuangan Dinas Pendidikan Kab. Kediri',
    boldTugas: false,
    centerTugas: false,
  });

  const [pengantar, setPengantar] = useState<SuratPengantarData>({
    nomorSurat: '900/ 680 /418.20.2.76.04/2026',
    tanggalSurat: todayIso(),
    kepadaYth: 'Kepala Dinas Pendidikan\nKab. Kediri\nBidang Keuangan',
    tujuanAlamat: 'Jln. Airlangga Paron',
    tujuanKota: 'Kediri',
    rows: [
      {
        id: 'p-1',
        uraian: 'Mengirimkan Berkas SPJ GAJI Desember 2026',
        jumlah: '2 (dua) Rangkap Berkas',
        keterangan: 'Dikirim dengan hormat, Terimakasih.',
      },
      {
        id: 'p-2',
        uraian: 'Mengirimkan Berkas BKU TW4 Tahun 2026\n\nSMP Negeri 4 Pare.\nBerkas Terlampir,',
        jumlah: '1 (satu) Rangkap berkas',
        keterangan: '',
      },
    ],
  });

  const [sppd, setSppd] = useState<SppdData>({
    pejabatBerwenang: settings.principalName,
    namaPegawai: allEmployees[17]?.nama || 'SETYO SUJADMIKO, S.Pd.,Gr.',
    pangkatGolongan: 'Penata, III/c',
    jabatan: 'Guru Muda',
    tingkatPerjalanan: '-',
    maksudPerjalanan: 'Workshop Budaya Sekolah Aman dan Nyaman Jenjang SMP Tahun 2026',
    alatAngkut: 'Kendaraan Umum',
    tempatBerangkat: settings.schoolName,
    tempatTujuan: 'Lotus Garden Hotel & Restauran Kediri',
    lamanya: '1 Hari',
    tanggalBerangkat: '02 Desember 2026',
    tanggalKembali: '02 Desember 2026',
    pengikut: '-',
    instansi: '',
    mataAnggaran: '',
    keteranganLain: '',
    tanggalDikeluarkan: todayIso(),
  });

  const [stSiswa, setStSiswa] = useState<SuratTugasSiswaData>({
    nomorSurat: '421.3 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    dasarSurat: 'Surat Undangan Panitia Lomba Tingkat Kabupaten',
    students: [
      { id: 's-1', nama: 'Ahmad Fauzi', nisn: '0123456789', kelas: 'VIII-A' },
      { id: 's-2', nama: 'Siti Nurhaliza', nisn: '0123456790', kelas: 'VIII-B' },
    ],
    pembimbing: allEmployees[4]?.nama || 'PUJI SRIANI, S.Pd.',
    nipPembimbing: allEmployees[4]?.nip || '',
    kegiatan: 'Mengikuti Lomba Olimpiade Sains Nasional (OSN) Tingkat Kabupaten',
    hariTanggal: 'Selasa, 22 Desember 2026',
    waktu: '07.30 WIB s.d. Selesai',
    tempat: 'SMP Negeri 1 Pare',
  });

  const [skSiswa, setSkSiswa] = useState<SuratKeteranganSiswaData>({
    template: 'lomba',
    nomorSurat: '425 / 681 / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    pejabatNama: settings.principalName,
    pejabatNip: settings.principalNip.replace(/^NIP\.?\s*/i, ''),
    pejabatPangkat: 'Pembina, IV/a',
    pejabatJabatan: 'Kepala Sekolah',
    pejabatNuptk: '9139749652300003',
    unitKerja: settings.schoolName,
    nama: 'SATRIA CONAN',
    nisn: '0129882925',
    nomorInduk: '4096',
    nomorPeserta: '21-002-004-5',
    tempatTanggalLahir: 'Kediri, 14 Juli 2012',
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    kelas: '9A',
    namaOrangTua: 'DODI PATRIA',
    alamat: 'Jl. Agung Puri Sumberbendo Asri Blok 86 RT04 RW 02 Sumberbendo Pare',
    sekolahAsal: 'YAYASAN PENDIDIK ISLAM SUNAN AMPEL AL-MUHSINI',
    diterimaDiKelas: 'VII',
    noKip: '6013 0127 6190 2276',
    noRekeningBri: '0555 01 05 6688506',
    tahunLulus: '2008',
    ttlIjazah: 'Kediri, 10 Maret 1994',
    ttlBenar: 'Kediri, 10 Maret 1992',
    keperluanLomba: 'Mengikuti Perlombaan Micros IPS di SMADA.',
    isiTidakAdaSkhu: DEFAULT_TIDAK_ADA_SKHU,
    tandaTanganAn: false,
    tandaTanganWakaJabatan: 'Waka Kesiswaan SMPN 4 PARE',
    tandaTanganWakaNama: 'PUJI SRIANI, S.Pd.',
    tandaTanganWakaNip: 'NIP. 19701124 199703 2 004',
  });

  const [rekomendasiSiswa, setRekomendasiSiswa] = useState<SuratRekomendasiSiswaData>({
    nomorSurat: '425 / 515 / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    pejabatNama: settings.principalName,
    pejabatNip: settings.principalNip.replace(/^NIP\.?\s*/i, ''),
    pejabatPangkat: settings.principalRank || 'Pembina, IV/a',
    pejabatJabatan: 'Kepala Sekolah',
    unitKerja: settings.schoolName,
    alamatSekolah: 'Jl. Merbabu, Plongko, Pare, Kecamatan Pare, Kabupaten Kediri, Jawa Timur - 64211',
    akreditasi: 'A',
    jumlahRombel: '10 (Sepuluh) Rombel',
    nama: 'NUR’AINI',
    tempatTanggalLahir: 'Kediri, 7 Mei 2008',
    nisn: '0083047020',
    kelas: '9 F',
    namaOrangTua: 'TANJUDIN NURHASAN',
    alamat: 'Jl. Eforbia A8 Rt.11 Rw. 17 Dsn. Tegalsari Ds. Tulungrejo',
    isiRekomendasi:
      'Berdasarkan Surat edaran Tentang PPDB SMA Dharma Wanita 1 Pare Boarding School bahwa siswa di atas benar-benar siswa SMP Negeri 4 Pare yang masih aktif. Kami merekomendasikan siswa kami yang bernama NUR’AINI untuk Melanjutkan studi akademik tahun 2024/2025 di SMA Dharma Wanita 1 Pare Boarding School.',
  });

  const dbStudents = studentDatabase?.students || [];
  const [studentSearch, setStudentSearch] = useState('');
  const filteredDbStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return dbStudents;
    return dbStudents.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.nomorInduk.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        (s.namaAyah || '').toLowerCase().includes(q) ||
        (s.namaIbu || '').toLowerCase().includes(q) ||
        s.namaOrangTua.toLowerCase().includes(q),
    );
  }, [dbStudents, studentSearch]);

  const applyDetectedStudent = (s: StudentRecord) => {
    const upperNama = (s.nama || '').toUpperCase();
    const fullTtl =
      s.ttl ||
      [s.tempatLahir, s.tanggalLahir].filter(Boolean).join(', ') ||
      '';
    const cleanOrtu = (
      s.namaAyah ||
      s.namaIbu ||
      s.namaOrangTua
        .replace(/^Ayah:\s*/i, '')
        .replace(/\s*\/\s*Ibu:.*$/i, '')
        .trim()
    ).toUpperCase();

    if (menu === 'surat-tugas-siswa') {
      setStSiswa((prev) => {
        const entry = {
          id: s.id,
          nama: upperNama,
          nisn: s.nisn || s.nomorInduk,
          kelas: s.kelas,
        };
        const exists = prev.students.some(
          (st) => st.nama.toLowerCase() === upperNama.toLowerCase(),
        );
        if (exists) return prev;
        const firstEmpty =
          prev.students.length === 1 && !prev.students[0].nama.trim();
        return {
          ...prev,
          students: firstEmpty ? [entry] : [...prev.students, entry],
        };
      });
    }

    setSkSiswa((prev) => ({
      ...prev,
      nama: upperNama || prev.nama,
      nisn: s.nisn || prev.nisn,
      nomorInduk: s.nomorInduk || prev.nomorInduk,
      nomorPeserta: s.nomorPeserta || prev.nomorPeserta,
      tempatTanggalLahir: fullTtl || prev.tempatTanggalLahir,
      jenisKelamin: s.jenisKelamin || prev.jenisKelamin,
      agama: s.agama || prev.agama,
      kelas: s.kelas || prev.kelas,
      diterimaDiKelas: s.kelas || prev.diterimaDiKelas,
      namaOrangTua: cleanOrtu || prev.namaOrangTua,
      alamat: s.alamat || prev.alamat,
      sekolahAsal: s.sekolahAsal || prev.sekolahAsal,
      noKip: s.noKip || prev.noKip,
      tahunLulus: s.tahunLulus || prev.tahunLulus,
    }));
    setRekomendasiSiswa((prev) => ({
      ...prev,
      nama: upperNama || prev.nama,
      tempatTanggalLahir: fullTtl || prev.tempatTanggalLahir,
      nisn: s.nisn || prev.nisn,
      kelas: s.kelas || prev.kelas,
      namaOrangTua: cleanOrtu || prev.namaOrangTua,
      alamat: s.alamat || prev.alamat,
    }));
    setPipKet((prev) => ({
      ...prev,
      nama: upperNama || prev.nama,
      ttl: fullTtl || prev.ttl,
      nisn: s.nisn || prev.nisn,
      namaOrangTua: cleanOrtu || prev.namaOrangTua,
      alamat: s.alamat || prev.alamat,
      kelas: s.kelas || prev.kelas,
      noKip: s.noKip || s.virtualAccount || prev.noKip,
      noRekening: s.noRekening || prev.noRekening,
      namaPemilikRekening: upperNama || prev.namaPemilikRekening,
      aktivasiRows:
        menu === 'surat-keterangan-pip' && prev.template === 'aktivasi'
          ? (() => {
              const row = {
                id: s.id,
                nama: upperNama,
                kelas: s.kelas,
                nisn: s.nisn,
                nominal: s.nominal || '750000',
                noRekening: s.noRekening,
                virtualAccount: s.virtualAccount || s.noKip,
              };
              const exists = prev.aktivasiRows.some(
                (r) => r.nama.toLowerCase() === upperNama.toLowerCase(),
              );
              return exists ? prev.aktivasiRows : [...prev.aktivasiRows, row];
            })()
          : prev.aktivasiRows,
    }));
    setPipKuasa((prev) => ({
      ...prev,
      siswaNama: upperNama || prev.siswaNama,
      siswaTtl: fullTtl || prev.siswaTtl,
      siswaNisn: s.nisn || prev.siswaNisn,
      siswaKelas: s.kelas || prev.siswaKelas,
      siswaAlamat: s.alamat || prev.siswaAlamat,
      pemberiNama: cleanOrtu || prev.pemberiNama,
      pemberiAlamat: s.alamat || prev.pemberiAlamat,
      noRekening: s.noRekening || prev.noRekening,
      atasNamaRekening: upperNama || prev.atasNamaRekening,
      kolektifRows:
        menu === 'surat-kuasa-pip' && prev.template === 'kolektif'
          ? (() => {
              const row = {
                id: s.id,
                nama: upperNama,
                sekolah: settings.schoolName,
                kelas: s.kelas,
              };
              const exists = prev.kolektifRows.some(
                (r) => r.nama.toLowerCase() === upperNama.toLowerCase(),
              );
              return exists ? prev.kolektifRows : [...prev.kolektifRows, row];
            })()
          : prev.kolektifRows,
    }));
  };

  const [pipKet, setPipKet] = useState<PipKeteranganData>({
    template: 'aktivasi',
    nomorSurat: '422 / 588 / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    tahunPip: String(settings.year),
    satuanPendidikan: settings.schoolName,
    aktivasiRows: [
      {
        id: 'pip-1',
        nama: 'PUJI LESTARI',
        kelas: '8F',
        nisn: '0112260975',
        nominal: '750000',
        noRekening: '055501074118501',
        virtualAccount: 'NG201920511931080073PI',
      },
    ],
    nama: 'WENY CHOLISTYANI',
    ttl: 'KEDIRI, 29 Desember 2011',
    nisn: '0118625864',
    namaOrangTua: 'DUNDI PRISTIYANI',
    alamat: 'Jl. Saroja RT 018 RW 005 Ds. Tulungrejo Kec. Pare',
    kelas: '8e',
    noKip: 'NG201920511931080077WI',
    namaBank: 'BRI',
    noRekening: '0555 - 01 - 073972 - 50 - 4',
    namaPemilikRekening: 'WENY CHOLISTYANI',
    tahunLulusAjaran: '2025/2026',
    wakilNama: 'LILIS SURYANI',
    wakilHubungan: 'Bibi',
    wakilAlamat: 'Jl. Penanggungan LK. V RT 060 RW 017 Ds. Pare Kec. Pare',
    wakilNoKtp: '3506176311860002',
  });

  const [pipKuasa, setPipKuasa] = useState<PipKuasaData>({
    template: 'penerimaan-bantuan',
    nomorSurat: '',
    tanggalSurat: todayIso(),
    pemberiNama: 'ANDI WIBOWO',
    pemberiTtl: '',
    pemberiAlamat: 'Jl. Rajawali RT 70 RW 19 LK 5 Kec. Pare',
    pemberiNoKtp: '3506172509890002',
    pemberiNoTelp: '0857 8413 6309',
    siswaNama: 'ARGA PUTRA PRIYAN TAMA',
    siswaTtl: 'Kediri, 29 Maret 2010',
    siswaNisn: '0104416842',
    siswaKelas: '8A',
    siswaAlamat: 'Jl. Rajawali RT 70 RW 19 LK 5 Kec. Pare',
    sekolahNama: settings.schoolName,
    sekolahAlamat: 'Jl. Merbabu Pare',
    penerimaNama: 'ANDI WIBOWO',
    penerimaTtl: '',
    penerimaJabatan: 'Wali Murid',
    penerimaAlamat: 'Jl. Rajawali RT 70 RW 19 LK 5 Kec. Pare',
    penerimaNoKtp: '3506172509890002',
    penerimaNoTelp: '0857 8413 6309',
    noRekening: '055501061535502',
    atasNamaRekening: 'ARGA PUTRA PRIYAN TAMA',
    namaBank: 'BANK RAKYAT INDONESIA',
    tahunAjaran: '2025/2026',
    kolektifRows: [
      { id: 'kol-1', nama: 'ARGA PUTRA PRIYAN TAMA', sekolah: settings.schoolName, kelas: '8A' },
    ],
  });

  const [kuasa, setKuasa] = useState<SuratKuasaData>({
    nomorSurat: '800 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    pemberiNama: settings.principalName,
    pemberiNip: settings.principalNip,
    pemberiJabatan: settings.principalTitle,
    pemberiAlamat: settings.schoolAddress,
    penerimaNama: allEmployees[6]?.nama || 'SLAMET HARIYANTO, S.Pd.',
    penerimaNip: allEmployees[6]?.nip || '',
    penerimaJabatan: allEmployees[6]?.jabatanBaris1 || 'Guru',
    penerimaAlamat: settings.schoolName,
    isiKuasa:
      'Pengambilan / pengurusan berkas administrasi sekolah di Dinas Pendidikan Kabupaten Kediri.',
  });

  const [skKepsek, setSkKepsek] = useState<SkKepalaSekolahData>({
    activeDoc: 'sk-pengangkatan',
    nomorSurat: '800 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: '2026-01-02',
    tentang: 'PENGANGKATAN PEGAWAI TIDAK TETAP',
    menimbang:
      'a. bahwa dalam rangka peningkatan mutu pendidikan diperlukan tenaga kependidikan yang kompeten.\nb. bahwa untuk menjamin kelancaran proses pembelajaran perlu mengangkat tenaga kependidikan.\nc. sesuai dengan diktum a dan b di atas, dipandang perlu menetapkan pengangkatan tenaga kependidikan (PTT).',
    mengingat:
      '1. Undang-Undang Republik Indonesia Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\n2. Peraturan Pemerintah Republik Indonesia No. 19 Tahun 2005 tentang Standar Nasional Pendidikan sebagaimana telah diubah terakhir dengan PP Nomor 13 Tahun 2015;\n3. Permendikbud RI No. 24 Tahun 2008 tentang Standar Tenaga Administrasi Sekolah/Madrasah;\n4. Permendikbud RI No. 25 Tahun 2008 tentang Standar Tenaga Perpustakaan Sekolah/Madrasah.',
    nama: 'DJAENURI',
    ttl: 'Kediri, 18 Agustus 1973',
    pendidikan: 'SMA / IPS, Th 1996',
    alamat: 'Dsn. Purwokerto Ds. Purwokerto RT. 002 RW. 003 Kec. Ngadiluwih Kab. Kediri',
    menetapkan: `KEPUTUSAN KEPALA ${settings.schoolName} TENTANG PENGANGKATAN PEGAWAI TIDAK TETAP.`,
    kesatu:
      'Mengangkat dan menetapkan personalia yang namanya tercantum dalam Surat Keputusan ini, sebagai Pegawai Tidak Tetap, terhitung mulai tanggal 01 Januari 2026 sampai dengan 31 Desember 2026.',
    kedua:
      'Segala biaya yang timbul akibat diterbitkannya Surat Keputusan ini dibebankan pada anggaran yang sesuai.',
    ketiga:
      'Bila terdapat kekeliruan dalam penetapan keputusan ini akan diadakan peninjauan kembali sebagaimana mestinya.',
    keempat: 'Keputusan ini berlaku selama satu Tahun (Tahun 2026).',
    ditetapkanDi: 'Kediri',
    lampiranNomor: '800 / 09 / 418.20.2.76.04 / 2026',
    lampiranTanggal: '02 Januari 2026',
    lampiranTentang: 'Tentang Pembagian Tugas Pegawai Tetap dan Tidak Tetap',
    rincianRows: [
      { id: 'rt-1', nama: 'SRI HARTINI', nip: '19730202 201408 2 002', pendidikan: 'SMA', jabatan: 'PNS II/a', tmt: '01-08-2014', tugas: 'Koordinator Tata Usaha: Admin. Persuratan kantor, Pengonsep Surat Menyurat, Bagian Kepegawaian Umum, Pembuat Daftar Gaji, Laporan Gaji' },
      { id: 'rt-2', nama: 'SUHARIYONO', nip: '19810824 201408 1 005', pendidikan: 'SMP', jabatan: 'PNS I/c', tmt: '01-08-2014', tugas: 'Membersihkan R. KS, TU, CBT, R. Staff, Teras R. Guru; Menyiapkan Minum KS & R. Guru; KM/WC R. KS; Kurir; Menyiapkan Upacara & R. Lab. Fisika' },
      { id: 'rt-3', nama: 'NIKEN PRIHATI. N.', nip: '991 001 008', pendidikan: 'SMEA', jabatan: 'PTT', tmt: '01-07-1990', tugas: 'Membantu Bag. Inventaris / Aset, Membuat Laporan Data Aset, Perpustakaan' },
      { id: 'rt-4', nama: 'TITIK YUNIARTI', nip: '991 001 007', pendidikan: 'SMEA', jabatan: 'PTT', tmt: '01-07-1991', tugas: 'Membunyikan Bel, Adm. Perlengkapan Kelas 7, Mengisi Buku Induk Kelas 7' },
      { id: 'rt-5', nama: 'LUKRIYAH', nip: '991 001 010', pendidikan: 'SMA', jabatan: 'PTT', tmt: '01-07-1997', tugas: 'Menyimpan & perawatan barang, Membantu adm. Keuangan, Belanja Barang, Membersihkan KM/WC Guru & Karyawan, Depan Musholla, R. Bendahara, R. Fotocopy' },
      { id: 'rt-6', nama: 'HANA SRIWATI', nip: '991 001 009', pendidikan: 'SMEA', jabatan: 'PTT', tmt: '01-07-1998', tugas: 'Admin. Kesiswaan, Mengisi buku Klapper, Mutasi Siswa, Buku Induk Kelas 8 A-J, Membantu Perpustakaan' },
      { id: 'rt-7', nama: 'ENDAH TRIWAHYUNI', nip: '991 001 019', pendidikan: 'SMA', jabatan: 'PTT', tmt: '01-07-2007', tugas: 'Membantu Admin. Persuratan kantor, Agenda surat masuk-keluar, Pembuatan Proposal, Mengisi Buku Induk Kelas 9 A-E' },
      { id: 'rt-8', nama: 'RINA SUSANTI, S.Pd', nip: '991 001 020', pendidikan: 'S1', jabatan: 'PTT', tmt: '01-11-2007', tugas: 'Bagian Operator Sekolah (DAPODIK, Data kepegawaian Online, Admin. Personalia, Usulan BSM & PIP), Operator Fingerprint, Lap. E-Kinerja' },
      { id: 'rt-9', nama: 'RUNI TRI. E, S.Pd', nip: '991 001 022', pendidikan: 'S1', jabatan: 'PTT', tmt: '01-11-2007', tugas: 'Membantu Adm. BOS, Membantu pengetikan Gaji' },
      { id: 'rt-10', nama: 'LILIK NURCHOLIDAH', nip: '991 001 023', pendidikan: 'MA', jabatan: 'PTT', tmt: '01-11-2007', tugas: 'Foto copy dan penjilidan, Mengisi buku induk kelas 9 F-I' },
      { id: 'rt-11', nama: 'SUHARTATIK', nip: '-', pendidikan: 'SMEA', jabatan: 'PTT', tmt: '01-06-2018', tugas: 'Membantu Administrasi Umum' },
      { id: 'rt-12', nama: 'RIRIS AYU FATMA N, S.E', nip: '-', pendidikan: 'S1', jabatan: 'PTT', tmt: '01-01-2019', tugas: 'Membantu Bendahara, Pembuatan Laporan Pajak' },
      { id: 'rt-13', nama: 'MOHAMMAD BUDIYONO', nip: '991 001 013', pendidikan: 'Paket B', jabatan: 'PTT', tmt: '01-07-1987', tugas: 'Kebersihan halaman belakang & teras kelas 9 D-J, Perpustakaan, Taman kelas 8 I-J & 9 D-J, KM/WC siswa 7-10, Jaga Malam (Minggu 1 & 3), Jaga Siang-Sore (Kamis-Sabtu)' },
      { id: 'rt-14', nama: 'DJAENURI', nip: '991 001 016', pendidikan: 'SMA', jabatan: 'PTT', tmt: '01-07-2004', tugas: 'Penjaga Malam, Membersihkan R. Guru, R. Piket' },
      { id: 'rt-15', nama: 'SUNOKO', nip: '991 001 018', pendidikan: 'SMA', jabatan: 'PTT', tmt: '01-07-2007', tugas: 'Kebersihan & Keamanan R. TU dan R. Kelas Sekolah Barat, KM/WC Guru & Siswa Sekolah Barat, Menyeberangkan Siswa, Kurir siswa sakit' },
      { id: 'rt-16', nama: 'SUWITO', nip: '991 001 025', pendidikan: 'SMA', jabatan: 'PTT', tmt: '-', tugas: 'Satpam, Menyeberangkan Siswa, Menerima Tamu, Halaman Depan, Teras Lab. Komputer, Taman Depan, Jaga Siang-Sore (Minggu & Tgl Merah)' },
      { id: 'rt-17', nama: 'SAIPI ISWAHYUDI', nip: '-', pendidikan: 'SMA', jabatan: 'PTT', tmt: '-', tugas: 'Kebersihan & Keamanan Kelas 8 A-F, UKS, Kelas 9 A-C, AULA, Green House, KM/WC No. 3-6 & 11-16, Jaga Malam (Minggu 2 & 4), Jaga Siang-Sore (Senin-Rabu)' },
    ],
    daftarUrutRows: [
      { id: 'du-1', nama: 'TITIK YUNIARTI', nip: '991 001 007' },
      { id: 'du-2', nama: "NIKEN PRIHATI NUR'AINI", nip: '991 001 008' },
      { id: 'du-3', nama: 'HANA SRIWATI', nip: '991 001 009' },
      { id: 'du-4', nama: 'LUKRIYAH', nip: '991 001 010' },
      { id: 'du-5', nama: 'SRI HARTINI', nip: '991 001 011' },
      { id: 'du-6', nama: 'MOHAMMAD BUDIYONO', nip: '991 001 013' },
      { id: 'du-7', nama: 'SUHARIYONO', nip: '991 001 015' },
      { id: 'du-8', nama: 'DJAENURI', nip: '991 001 016' },
      { id: 'du-9', nama: 'SUNOKO', nip: '991 001 018' },
      { id: 'du-10', nama: 'ENDAH TRIWAHYUNI', nip: '991 001 019' },
      { id: 'du-11', nama: 'RINA SUSANTI', nip: '991 001 020' },
      { id: 'du-12', nama: 'RUNI TRI ETIKASARI', nip: '991 001 022' },
      { id: 'du-13', nama: 'LILIK NURCHOLIDAH', nip: '991 001 023' },
      { id: 'du-14', nama: 'ARIFIN', nip: '991 001 024' },
      { id: 'du-15', nama: 'SUWITO', nip: '991 001 025' },
    ],
  });

  const applyExtractedSampleToMenu = (
    targetMenu: LetterMenuKey,
    ext: Record<string, string>,
  ) => {
    if (targetMenu === 'surat-keterangan-guru') {
      setSkGuru((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        nama: ext.nama || prev.nama,
        nip: ext.nip || prev.nip,
        pangkatGolongan: ext.pangkatGolongan || prev.pangkatGolongan,
        jabatan: ext.jabatan || prev.jabatan,
        unitKerja: ext.unitKerja || prev.unitKerja,
        isiKeterangan: ext.isiKeterangan || prev.isiKeterangan,
      }));
    } else if (targetMenu === 'surat-tugas-guru') {
      setStGuru((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        dasarSurat: ext.dasarSurat || prev.dasarSurat,
        unitKerja: ext.unitKerja || prev.unitKerja,
        tugas: ext.tugas || prev.tugas,
        hariTanggal: ext.hariTanggal || prev.hariTanggal,
        jam: ext.jam || prev.jam,
        tempat: ext.tempat || prev.tempat,
        teachers:
          ext.nama && prev.teachers.length > 0
            ? [
                {
                  ...prev.teachers[0],
                  nama: ext.nama,
                  nip: ext.nip || prev.teachers[0].nip,
                  pangkatGolongan: ext.pangkatGolongan || prev.teachers[0].pangkatGolongan,
                  jabatan: ext.jabatan || prev.teachers[0].jabatan,
                },
                ...prev.teachers.slice(1),
              ]
            : prev.teachers,
      }));
    } else if (targetMenu === 'surat-pengantar') {
      setPengantar((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        kepadaYth: ext.kepadaYth || prev.kepadaYth,
        rows:
          ext.uraian && prev.rows.length > 0
            ? [{ ...prev.rows[0], uraian: ext.uraian }, ...prev.rows.slice(1)]
            : prev.rows,
      }));
    } else if (targetMenu === 'surat-kuasa') {
      setKuasa((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        penerimaNama: ext.nama || prev.penerimaNama,
        penerimaNip: ext.nip || prev.penerimaNip,
        penerimaJabatan: ext.jabatan || prev.penerimaJabatan,
        penerimaAlamat: ext.alamat || prev.penerimaAlamat,
        isiKuasa: ext.isiKuasa || prev.isiKuasa,
      }));
    } else if (targetMenu === 'surat-tugas-siswa') {
      setStSiswa((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        dasarSurat: ext.dasarSurat || prev.dasarSurat,
        kegiatan: ext.tugas || prev.kegiatan,
        hariTanggal: ext.hariTanggal || prev.hariTanggal,
        waktu: ext.jam || prev.waktu,
        tempat: ext.tempat || prev.tempat,
      }));
    } else if (targetMenu === 'surat-keterangan-siswa') {
      setSkSiswa((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        nama: ext.nama || prev.nama,
        nisn: ext.nisn || prev.nisn,
        tempatTanggalLahir: ext.ttl || prev.tempatTanggalLahir,
        alamat: ext.alamat || prev.alamat,
        kelas: ext.kelas || prev.kelas,
        isiTidakAdaSkhu:
          prev.template === 'tidak-ada-skl' && ext.isiKeterangan
            ? ext.isiKeterangan
            : prev.isiTidakAdaSkhu,
      }));
    } else if (targetMenu === 'surat-rekomendasi-siswa') {
      setRekomendasiSiswa((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        nama: (ext.nama || prev.nama).toUpperCase(),
        nisn: ext.nisn || prev.nisn,
        tempatTanggalLahir: ext.ttl || prev.tempatTanggalLahir,
        alamat: ext.alamat || prev.alamat,
        kelas: ext.kelas || prev.kelas,
      }));
    } else if (targetMenu === 'surat-keterangan-pip') {
      setPipKet((prev) => ({
        ...prev,
        nomorSurat: ext.nomorSurat || prev.nomorSurat,
        nama: ext.nama || prev.nama,
        nisn: ext.nisn || prev.nisn,
        ttl: ext.ttl || prev.ttl,
        alamat: ext.alamat || prev.alamat,
        kelas: ext.kelas || prev.kelas,
      }));
    } else if (targetMenu === 'surat-kuasa-pip') {
      setPipKuasa((prev) => ({
        ...prev,
        penerimaNama: ext.nama || prev.penerimaNama,
        penerimaAlamat: ext.alamat || prev.penerimaAlamat,
        siswaNama: ext.nama || prev.siswaNama,
        siswaKelas: ext.kelas || prev.siswaKelas,
      }));
    }
  };

  const activeSample = letterSamples?.[menu];

  useEffect(() => {
    if (!activeSample) return;
    if (appliedSampleIdRef.current[menu] === activeSample.id) return;
    appliedSampleIdRef.current[menu] = activeSample.id;
    applyExtractedSampleToMenu(menu, activeSample.extracted || {});
  }, [menu, activeSample]);

  const handleUploadSampleLetter = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSample(true);
    setSampleNotice(null);
    try {
      const parsed = await parseLetterSampleFile(file, menu);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('Gagal membaca file contoh surat.'));
        reader.readAsDataURL(file);
      });
      const sample: LetterSampleRecord = {
        id: `sample-${menu}-${Date.now()}`,
        menu,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        uploadedAt: new Date().toLocaleString('id-ID'),
        rawText: parsed.rawText.slice(0, 8000),
        extracted: parsed.extracted,
        dataUrl,
      };
      appliedSampleIdRef.current[menu] = sample.id;
      applyExtractedSampleToMenu(menu, parsed.extracted);
      await uploadRemoteFile(sample.id, sample.fileName, sample.fileType, dataUrl);
      onSaveLetterSample?.(menu, sample);
      setSampleNotice(
        `Contoh surat "${file.name}" berhasil dibaca & disesuaikan otomatis untuk semua device!`,
      );
    } catch (err) {
      setSampleNotice(err instanceof Error ? err.message : 'Gagal memproses contoh surat.');
    } finally {
      setUploadingSample(false);
      e.target.value = '';
    }
  };

  const [printConfig, setPrintConfig] = useState<PrintPageConfig>({
    paperSize: 'a4',
    orientation: 'portrait',
    marginCss: '20mm',
  });

  const generatePdf = async (skipDownload: boolean) => {
    if (menu === 'surat-keterangan-guru') return exportSuratKeteranganGuruPdf(skGuru, settings, skipDownload);
    if (menu === 'surat-tugas-guru') return exportSuratTugasGuruPdf(stGuru, settings, skipDownload);
    if (menu === 'surat-pengantar') return exportSuratPengantarPdf(pengantar, settings, skipDownload);
    if (menu === 'sppd') return exportSppdPdf(sppd, settings, skipDownload);
    if (menu === 'surat-tugas-siswa') return exportSuratTugasSiswaPdf(stSiswa, settings, skipDownload);
    if (menu === 'surat-keterangan-siswa') return exportSuratKeteranganSiswaPdf(skSiswa, settings, skipDownload);
    if (menu === 'surat-rekomendasi-siswa')
      return exportSuratRekomendasiSiswaPdf(rekomendasiSiswa, settings, skipDownload);
    if (menu === 'surat-keterangan-pip') return exportPipKeteranganPdf(pipKet, settings, skipDownload);
    if (menu === 'surat-kuasa-pip') return exportPipKuasaPdf(pipKuasa, settings, skipDownload);
    if (menu === 'surat-kuasa') return exportSuratKuasaPdf(kuasa, settings, skipDownload);
    if (menu === 'sk-kepala-sekolah') return exportSkKepalaSekolahPdf(skKepsek, settings, skipDownload);
    return null;
  };

  useEffect(() => {
    setArchiveSnapshotGenerator(async () => {
      const out = await generatePdf(true);
      if (!out) return null;
      return {
        folderName: MENU_TITLES[menu] || 'Arsip Surat',
        ...out,
      };
    });
    return () => setArchiveSnapshotGenerator(null);
  }, [menu, settings, skGuru, stGuru, pengantar, sppd, stSiswa, skSiswa, rekomendasiSiswa, pipKet, pipKuasa, kuasa, skKepsek]);

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await generatePdf(false);
    } finally {
      setExporting(false);
    }
  };

  const applyEmpToSkGuru = (empId: string) => {
    const emp = allEmployees.find((e) => e.id === empId);
    if (!emp) return;
    setSkGuru((prev) => ({
      ...prev,
      nama: emp.nama,
      nip: (emp.nip || '-').replace(/^NIP\.?\s*/i, ''),
      pangkatGolongan: emp.golongan || '-',
      jabatan: emp.jabatanBaris2 ? `${emp.jabatanBaris1} ${emp.jabatanBaris2}` : emp.jabatanBaris1,
    }));
  };

  const applyEmpToTeacherRow = (idx: number, empId: string) => {
    const emp = allEmployees.find((e) => e.id === empId);
    if (!emp) return;
    const next = [...stGuru.teachers];
    next[idx] = {
      ...next[idx],
      nama: emp.nama,
      nip: (emp.nip || '-').replace(/^NIP\.?\s*/i, ''),
      pangkatGolongan: emp.golongan || '-',
      jabatan: emp.jabatanBaris2 ? `${emp.jabatanBaris1} ${emp.jabatanBaris2}` : emp.jabatanBaris1,
    };
    setStGuru({ ...stGuru, teachers: next });
  };

  const applyEmpToSppd = (empId: string) => {
    const emp = allEmployees.find((e) => e.id === empId);
    if (!emp) return;
    setSppd((prev) => ({
      ...prev,
      namaPegawai: emp.nama,
      pangkatGolongan: emp.golongan || '-',
      jabatan: emp.jabatanBaris2 ? `${emp.jabatanBaris1} ${emp.jabatanBaris2}` : emp.jabatanBaris1,
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4 print:max-w-none print:p-0 print:m-0 print:space-y-0">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{MENU_TITLES[menu]}</h2>
          <p className="text-xs text-slate-500">
            Format resmi {settings.schoolName} • Klik Cetak PDF untuk mengunduh dokumen siap cetak
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PrintOptionsSelector
            value={printConfig}
            onChange={(next) => setPrintConfig({ ...next, marginCss: '20mm' })}
          />
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPdf}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {exporting ? 'Membuat PDF...' : 'Cetak PDF'}
          </button>
          <button
            type="button"
            onClick={() => triggerBrowserPrint({ ...printConfig, marginCss: '20mm' })}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start print:block">
        {editMode && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 no-print">
            {menu !== 'sppd' && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-sky-900">
                      Upload Contoh Surat (.docx / .doc / .txt)
                    </p>
                    <p className="text-[11px] text-sky-700">
                      Otomatis membaca isi contoh surat &amp; sinkron ke semua komputer/device.
                    </p>
                  </div>
                  <label className="px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingSample ? 'Membaca...' : 'Upload Contoh'}</span>
                    <input
                      type="file"
                      accept=".docx,.doc,.txt"
                      onChange={handleUploadSampleLetter}
                      className="hidden"
                    />
                  </label>
                </div>
                {sampleNotice && (
                  <p className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                    {sampleNotice}
                  </p>
                )}
                {activeSample && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white border border-sky-200 rounded-lg px-2.5 py-1.5">
                    <span className="text-slate-700 truncate max-w-[220px]">
                      Contoh aktif: <strong>{activeSample.fileName}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadFileItem(
                            activeSample.id,
                            activeSample.dataUrl,
                            activeSample.fileName,
                          )
                        }
                        className="px-2 py-0.5 bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold rounded flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        Unduh
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveLetterSample?.(menu, undefined)}
                        className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {menu === 'surat-keterangan-guru' && (
              <>
                <QuickEmployeeSelect
                  employees={allEmployees}
                  onSelect={applyEmpToSkGuru}
                  label="Ambil Cepat Data Guru / Karyawan"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={skGuru.nomorSurat}
                    onChange={(v) => setSkGuru({ ...skGuru, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={skGuru.tanggalSurat}
                    onChange={(v) => setSkGuru({ ...skGuru, tanggalSurat: v })}
                  />
                </div>
                <InputField
                  label="Nama Lengkap"
                  value={skGuru.nama}
                  onChange={(v) => setSkGuru({ ...skGuru, nama: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <InputField
                      label="NIP"
                      value={skGuru.nip}
                      onChange={(v) => setSkGuru({ ...skGuru, nip: v })}
                    />
                  </div>
                  <InputField
                    label="Pangkat / Gol"
                    value={skGuru.pangkatGolongan}
                    onChange={(v) => setSkGuru({ ...skGuru, pangkatGolongan: v })}
                  />
                </div>
                <InputField
                  label="Jabatan"
                  value={skGuru.jabatan}
                  onChange={(v) => setSkGuru({ ...skGuru, jabatan: v })}
                />
                <InputField
                  label="Unit Kerja"
                  value={skGuru.unitKerja}
                  onChange={(v) => setSkGuru({ ...skGuru, unitKerja: v })}
                />
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">Isi Keterangan</label>
                    <FormatToolbar
                      bold={Boolean(skGuru.boldBody)}
                      center={Boolean(skGuru.centerBody)}
                      onToggleBold={() => setSkGuru({ ...skGuru, boldBody: !skGuru.boldBody })}
                      onToggleCenter={() => setSkGuru({ ...skGuru, centerBody: !skGuru.centerBody })}
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={skGuru.isiKeterangan}
                    onChange={(e) => setSkGuru({ ...skGuru, isiKeterangan: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </>
            )}

            {menu === 'surat-tugas-guru' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={stGuru.nomorSurat}
                    onChange={(v) => setStGuru({ ...stGuru, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={stGuru.tanggalSurat}
                    onChange={(v) => setStGuru({ ...stGuru, tanggalSurat: v })}
                  />
                </div>
                <TextAreaField
                  label="Dasar Surat"
                  value={stGuru.dasarSurat}
                  onChange={(v) => setStGuru({ ...stGuru, dasarSurat: v })}
                />

                <div className="space-y-2 border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Pegawai yang Ditugaskan ({stGuru.teachers.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStGuru({
                          ...stGuru,
                          teachers: [
                            ...stGuru.teachers,
                            {
                              id: `t-${Date.now()}`,
                              nama: '',
                              nip: '',
                              pangkatGolongan: '',
                              jabatan: '',
                            },
                          ],
                        })
                      }
                      className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Orang
                    </button>
                  </div>

                  {stGuru.teachers.map((t, idx) => (
                    <div
                      key={t.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <select
                          defaultValue=""
                          onChange={(e) => applyEmpToTeacherRow(idx, e.target.value)}
                          className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="" disabled>
                            -- Pilih Pegawai #{idx + 1} --
                          </option>
                          {allEmployees.map((emp) => (
                            <option key={emp.id} value={emp.id}>
                              {emp.nama}
                            </option>
                          ))}
                        </select>
                        {stGuru.teachers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setStGuru({
                                ...stGuru,
                                teachers: stGuru.teachers.filter((x) => x.id !== t.id),
                              })
                            }
                            className="p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <InputField
                        label="Nama"
                        value={t.nama}
                        onChange={(v) => {
                          const next = [...stGuru.teachers];
                          next[idx] = { ...t, nama: v };
                          setStGuru({ ...stGuru, teachers: next });
                        }}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <InputField
                          label="NIP"
                          value={t.nip}
                          onChange={(v) => {
                            const next = [...stGuru.teachers];
                            next[idx] = { ...t, nip: v };
                            setStGuru({ ...stGuru, teachers: next });
                          }}
                        />
                        <InputField
                          label="Pangkat / Gol.Ruang"
                          value={t.pangkatGolongan}
                          onChange={(v) => {
                            const next = [...stGuru.teachers];
                            next[idx] = { ...t, pangkatGolongan: v };
                            setStGuru({ ...stGuru, teachers: next });
                          }}
                        />
                      </div>
                      <InputField
                        label="Jabatan"
                        value={t.jabatan}
                        onChange={(v) => {
                          const next = [...stGuru.teachers];
                          next[idx] = { ...t, jabatan: v };
                          setStGuru({ ...stGuru, teachers: next });
                        }}
                      />
                    </div>
                  ))}
                </div>

                <InputField
                  label="Unit Kerja"
                  value={stGuru.unitKerja}
                  onChange={(v) => setStGuru({ ...stGuru, unitKerja: v })}
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      1. Uraian Tugas (Untuk)
                    </label>
                    <FormatToolbar
                      bold={Boolean(stGuru.boldTugas)}
                      center={Boolean(stGuru.centerTugas)}
                      onToggleBold={() => setStGuru({ ...stGuru, boldTugas: !stGuru.boldTugas })}
                      onToggleCenter={() =>
                        setStGuru({ ...stGuru, centerTugas: !stGuru.centerTugas })
                      }
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={stGuru.tugas}
                    onChange={(e) => setStGuru({ ...stGuru, tugas: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Hari / Tanggal"
                    value={stGuru.hariTanggal}
                    onChange={(v) => setStGuru({ ...stGuru, hariTanggal: v })}
                  />
                  <InputField
                    label="Jam"
                    value={stGuru.jam}
                    onChange={(v) => setStGuru({ ...stGuru, jam: v })}
                  />
                </div>
                <InputField
                  label="Tempat"
                  value={stGuru.tempat}
                  onChange={(v) => setStGuru({ ...stGuru, tempat: v })}
                />
              </>
            )}

            {menu === 'surat-pengantar' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={pengantar.nomorSurat}
                    onChange={(v) => setPengantar({ ...pengantar, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={pengantar.tanggalSurat}
                    onChange={(v) => setPengantar({ ...pengantar, tanggalSurat: v })}
                  />
                </div>
                <TextAreaField
                  label="Kepada Yth."
                  value={pengantar.kepadaYth}
                  onChange={(v) => setPengantar({ ...pengantar, kepadaYth: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Alamat Tujuan"
                    value={pengantar.tujuanAlamat}
                    onChange={(v) => setPengantar({ ...pengantar, tujuanAlamat: v })}
                  />
                  <InputField
                    label="Kota Tujuan"
                    value={pengantar.tujuanKota}
                    onChange={(v) => setPengantar({ ...pengantar, tujuanKota: v })}
                  />
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Daftar Berkas ({pengantar.rows.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPengantar({
                          ...pengantar,
                          rows: [
                            ...pengantar.rows,
                            { id: `p-${Date.now()}`, uraian: '', jumlah: '', keterangan: '' },
                          ],
                        })
                      }
                      className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Baris
                    </button>
                  </div>
                  {pengantar.rows.map((r, idx) => (
                    <div
                      key={r.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-600">Baris #{idx + 1}</span>
                        {pengantar.rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPengantar({
                                ...pengantar,
                                rows: pengantar.rows.filter((x) => x.id !== r.id),
                              })
                            }
                            className="p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <InputField
                        label="Uraian"
                        value={r.uraian}
                        onChange={(v) => {
                          const next = [...pengantar.rows];
                          next[idx] = { ...r, uraian: v };
                          setPengantar({ ...pengantar, rows: next });
                        }}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <InputField
                          label="Jumlah"
                          value={r.jumlah}
                          onChange={(v) => {
                            const next = [...pengantar.rows];
                            next[idx] = { ...r, jumlah: v };
                            setPengantar({ ...pengantar, rows: next });
                          }}
                        />
                        <InputField
                          label="Keterangan"
                          value={r.keterangan}
                          onChange={(v) => {
                            const next = [...pengantar.rows];
                            next[idx] = { ...r, keterangan: v };
                            setPengantar({ ...pengantar, rows: next });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {menu === 'sppd' && (
              <>
                <QuickEmployeeSelect
                  employees={allEmployees}
                  onSelect={applyEmpToSppd}
                  label="Ambil Cepat Pegawai yang Diperintah"
                />
                <InputField
                  label="1. Pejabat yang berwenang memberi perintah"
                  value={sppd.pejabatBerwenang}
                  onChange={(v) => setSppd({ ...sppd, pejabatBerwenang: v })}
                />
                <InputField
                  label="2. Nama Pegawai yang diperintah"
                  value={sppd.namaPegawai}
                  onChange={(v) => setSppd({ ...sppd, namaPegawai: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="3a. Pangkat dan Golongan"
                    value={sppd.pangkatGolongan}
                    onChange={(v) => setSppd({ ...sppd, pangkatGolongan: v })}
                  />
                  <InputField
                    label="3b. Jabatan"
                    value={sppd.jabatan}
                    onChange={(v) => setSppd({ ...sppd, jabatan: v })}
                  />
                </div>
                <TextAreaField
                  label="4. Maksud Perjalanan Dinas"
                  value={sppd.maksudPerjalanan}
                  onChange={(v) => setSppd({ ...sppd, maksudPerjalanan: v })}
                />
                <InputField
                  label="5. Alat angkut yang dipergunakan"
                  value={sppd.alatAngkut}
                  onChange={(v) => setSppd({ ...sppd, alatAngkut: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="6a. Tempat Berangkat"
                    value={sppd.tempatBerangkat}
                    onChange={(v) => setSppd({ ...sppd, tempatBerangkat: v })}
                  />
                  <InputField
                    label="6b. Tempat Tujuan"
                    value={sppd.tempatTujuan}
                    onChange={(v) => setSppd({ ...sppd, tempatTujuan: v })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <InputField
                    label="7a. Lamanya"
                    value={sppd.lamanya}
                    onChange={(v) => setSppd({ ...sppd, lamanya: v })}
                  />
                  <InputField
                    label="7b. Tgl Berangkat"
                    value={sppd.tanggalBerangkat}
                    onChange={(v) => setSppd({ ...sppd, tanggalBerangkat: v })}
                  />
                  <InputField
                    label="7c. Tgl Kembali"
                    value={sppd.tanggalKembali}
                    onChange={(v) => setSppd({ ...sppd, tanggalKembali: v })}
                  />
                </div>
                <InputField
                  label="Tanggal Dikeluarkan"
                  type="date"
                  value={sppd.tanggalDikeluarkan}
                  onChange={(v) => setSppd({ ...sppd, tanggalDikeluarkan: v })}
                />
              </>
            )}

            {menu === 'surat-tugas-siswa' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={stSiswa.nomorSurat}
                    onChange={(v) => setStSiswa({ ...stSiswa, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={stSiswa.tanggalSurat}
                    onChange={(v) => setStSiswa({ ...stSiswa, tanggalSurat: v })}
                  />
                </div>
                <InputField
                  label="Dasar Surat"
                  value={stSiswa.dasarSurat}
                  onChange={(v) => setStSiswa({ ...stSiswa, dasarSurat: v })}
                />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">
                      Daftar Siswa ({stSiswa.students.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setStSiswa({
                          ...stSiswa,
                          students: [
                            ...stSiswa.students,
                            { id: `s-${Date.now()}`, nama: '', nisn: '', kelas: '' },
                          ],
                        })
                      }
                      className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Siswa
                    </button>
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {stSiswa.students.map((st, idx) => (
                      <div
                        key={st.id}
                        className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 p-2 rounded-lg border border-slate-200"
                      >
                        <input
                          type="text"
                          placeholder={`Nama Siswa ${idx + 1}`}
                          value={st.nama}
                          onChange={(e) => {
                            const next = [...stSiswa.students];
                            next[idx] = { ...st, nama: e.target.value };
                            setStSiswa({ ...stSiswa, students: next });
                          }}
                          className="col-span-5 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                        <input
                          type="text"
                          placeholder="NISN"
                          value={st.nisn}
                          onChange={(e) => {
                            const next = [...stSiswa.students];
                            next[idx] = { ...st, nisn: e.target.value };
                            setStSiswa({ ...stSiswa, students: next });
                          }}
                          className="col-span-4 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Kelas"
                          value={st.kelas}
                          onChange={(e) => {
                            const next = [...stSiswa.students];
                            next[idx] = { ...st, kelas: e.target.value };
                            setStSiswa({ ...stSiswa, students: next });
                          }}
                          className="col-span-2 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStSiswa({
                              ...stSiswa,
                              students: stSiswa.students.filter((x) => x.id !== st.id),
                            })
                          }
                          className="col-span-1 p-1 text-rose-600 hover:bg-rose-100 rounded flex justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <TextAreaField
                  label="Kegiatan"
                  value={stSiswa.kegiatan}
                  onChange={(v) => setStSiswa({ ...stSiswa, kegiatan: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Hari / Tanggal"
                    value={stSiswa.hariTanggal}
                    onChange={(v) => setStSiswa({ ...stSiswa, hariTanggal: v })}
                  />
                  <InputField
                    label="Waktu"
                    value={stSiswa.waktu}
                    onChange={(v) => setStSiswa({ ...stSiswa, waktu: v })}
                  />
                </div>
                <InputField
                  label="Tempat"
                  value={stSiswa.tempat}
                  onChange={(v) => setStSiswa({ ...stSiswa, tempat: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Guru Pembimbing"
                    value={stSiswa.pembimbing}
                    onChange={(v) => setStSiswa({ ...stSiswa, pembimbing: v })}
                  />
                  <InputField
                    label="NIP Pembimbing"
                    value={stSiswa.nipPembimbing}
                    onChange={(v) => setStSiswa({ ...stSiswa, nipPembimbing: v })}
                  />
                </div>
              </>
            )}

            {(menu === 'surat-tugas-siswa' ||
              menu === 'surat-keterangan-siswa' ||
              menu === 'surat-rekomendasi-siswa' ||
              menu === 'surat-keterangan-pip' ||
              menu === 'surat-kuasa-pip') && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-900">
                    <FileSpreadsheet className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold">
                      Sumber: DATA SISWA LENGKAP ({dbStudents.length} Siswa)
                    </span>
                  </div>
                  {dbStudents.length > 0 &&
                    (menu === 'surat-tugas-siswa' ||
                      menu === 'surat-keterangan-pip' ||
                      menu === 'surat-kuasa-pip') && (
                      <button
                        type="button"
                        onClick={() => {
                          if (menu === 'surat-tugas-siswa') {
                            setStSiswa((prev) => ({
                              ...prev,
                              students: dbStudents.map((s) => ({
                                id: s.id,
                                nama: s.nama,
                                nisn: s.nisn,
                                kelas: s.kelas,
                              })),
                            }));
                          } else if (menu === 'surat-keterangan-pip') {
                            setPipKet((prev) => ({
                              ...prev,
                              aktivasiRows: dbStudents.map((s) => ({
                                id: s.id,
                                nama: s.nama,
                                kelas: s.kelas,
                                nisn: s.nisn,
                                nominal: s.nominal || '750000',
                                noRekening: s.noRekening,
                                virtualAccount: s.virtualAccount || s.noKip,
                              })),
                            }));
                          } else if (menu === 'surat-kuasa-pip') {
                            setPipKuasa((prev) => ({
                              ...prev,
                              kolektifRows: dbStudents.map((s) => ({
                                id: s.id,
                                nama: s.nama,
                                sekolah: settings.schoolName,
                                kelas: s.kelas,
                              })),
                            }));
                          }
                        }}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold rounded-lg cursor-pointer"
                      >
                        Muat Semua ke Tabel
                      </button>
                    )}
                </div>

                {dbStudents.length > 0 ? (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-emerald-700 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Cari nama siswa, NISN, NIPD, atau kelas..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      {studentSearch && (
                        <button
                          type="button"
                          onClick={() => setStudentSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Hapus pencarian"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {studentSearch.trim() ? (
                      <div className="max-h-48 overflow-y-auto rounded-lg border border-emerald-200 bg-white divide-y divide-slate-100">
                        {filteredDbStudents.length === 0 ? (
                          <p className="px-3 py-2.5 text-xs text-slate-500 text-center">
                            Siswa &ldquo;{studentSearch}&rdquo; tidak ditemukan.
                          </p>
                        ) : (
                          filteredDbStudents.slice(0, 50).map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                applyDetectedStudent(s);
                                setStudentSearch('');
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="font-semibold text-slate-800 truncate">
                                {s.nama}
                              </span>
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {s.kelas ? `Kelas ${s.kelas}` : ''}{' '}
                                {s.nisn ? `• ${s.nisn}` : ''}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    ) : (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const found = dbStudents.find((x) => x.id === e.target.value);
                          if (found) applyDetectedStudent(found);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white"
                      >
                        <option value="" disabled>
                          -- Pilih Siswa dari DATA SISWA LENGKAP ({dbStudents.length}) --
                        </option>
                        {dbStudents.map((s, idx) => (
                          <option key={s.id} value={s.id}>
                            {idx + 1}. {s.nama} {s.kelas ? `(${s.kelas})` : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-emerald-800">
                    Belum ada data siswa. Upload file Excel (.xlsx) di menu{' '}
                    <strong>DATA SISWA → DATA SISWA LENGKAP</strong> agar otomatis terbaca di sini.
                  </p>
                )}
              </div>
            )}

            {menu === 'surat-rekomendasi-siswa' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={rekomendasiSiswa.nomorSurat}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={rekomendasiSiswa.tanggalSurat}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, tanggalSurat: v })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Akreditasi Tapel"
                    value={rekomendasiSiswa.akreditasi}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, akreditasi: v })}
                  />
                  <InputField
                    label="Jumlah Rombel Kelas 9"
                    value={rekomendasiSiswa.jumlahRombel}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, jumlahRombel: v })}
                  />
                </div>
                <InputField
                  label="Alamat Sekolah"
                  value={rekomendasiSiswa.alamatSekolah}
                  onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, alamatSekolah: v })}
                />
                <InputField
                  label="Nama Lengkap Siswa"
                  value={rekomendasiSiswa.nama}
                  onChange={(v) =>
                    setRekomendasiSiswa({ ...rekomendasiSiswa, nama: v.toUpperCase() })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Tempat/Tanggal Lahir"
                    value={rekomendasiSiswa.tempatTanggalLahir}
                    onChange={(v) =>
                      setRekomendasiSiswa({ ...rekomendasiSiswa, tempatTanggalLahir: v })
                    }
                  />
                  <InputField
                    label="NISN"
                    value={rekomendasiSiswa.nisn}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, nisn: v })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Kelas"
                    value={rekomendasiSiswa.kelas}
                    onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, kelas: v })}
                  />
                  <InputField
                    label="Nama Orang Tua"
                    value={rekomendasiSiswa.namaOrangTua}
                    onChange={(v) =>
                      setRekomendasiSiswa({ ...rekomendasiSiswa, namaOrangTua: v.toUpperCase() })
                    }
                  />
                </div>
                <InputField
                  label="Alamat Siswa"
                  value={rekomendasiSiswa.alamat}
                  onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, alamat: v })}
                />
                <TextAreaField
                  label="Isi Surat Rekomendasi"
                  rows={4}
                  value={rekomendasiSiswa.isiRekomendasi}
                  onChange={(v) => setRekomendasiSiswa({ ...rekomendasiSiswa, isiRekomendasi: v })}
                />
              </>
            )}

            {menu === 'surat-keterangan-siswa' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Pilih Jenis Surat Keterangan Siswa
                  </label>
                  <select
                    value={skSiswa.template}
                    onChange={(e) => {
                      const tpl = e.target.value as StudentLetterTemplate;
                      setSkSiswa((prev) => ({
                        ...prev,
                        template: tpl,
                        tandaTanganAn: tpl === 'kehilangan',
                      }));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="lomba">1. Surat Keterangan Lomba Siswa</option>
                    <option value="penerimaan">2. Surat Keterangan Penerimaan Siswa</option>
                    <option value="tidak-ada-skl">3. Surat Keterangan Tidak Ada SKL / SKHUN</option>
                    <option value="kehilangan">4. Surat Keterangan Kehilangan Buku Tabungan KIP</option>
                    <option value="penulisan-ijazah">
                      5. Surat Keterangan Kesalahan Penulisan Ijazah
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={skSiswa.nomorSurat}
                    onChange={(v) => setSkSiswa({ ...skSiswa, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={skSiswa.tanggalSurat}
                    onChange={(v) => setSkSiswa({ ...skSiswa, tanggalSurat: v })}
                  />
                </div>
                <InputField
                  label="Nama Lengkap Siswa"
                  value={skSiswa.nama}
                  onChange={(v) => setSkSiswa({ ...skSiswa, nama: v.toUpperCase() })}
                />

                {skSiswa.template === 'penulisan-ijazah' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Nomor Induk"
                        value={skSiswa.nomorInduk}
                        onChange={(v) => setSkSiswa({ ...skSiswa, nomorInduk: v })}
                      />
                      <InputField
                        label="Nomor Peserta"
                        value={skSiswa.nomorPeserta}
                        onChange={(v) => setSkSiswa({ ...skSiswa, nomorPeserta: v })}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Tempat, Tanggal Lahir"
                        value={skSiswa.tempatTanggalLahir}
                        onChange={(v) => setSkSiswa({ ...skSiswa, tempatTanggalLahir: v })}
                      />
                      <InputField
                        label="Tahun Lulus"
                        value={skSiswa.tahunLulus}
                        onChange={(v) => setSkSiswa({ ...skSiswa, tahunLulus: v })}
                      />
                    </div>
                    <InputField
                      label="TTL Tercantum pada Ijazah"
                      value={skSiswa.ttlIjazah}
                      onChange={(v) => setSkSiswa({ ...skSiswa, ttlIjazah: v })}
                    />
                    <InputField
                      label="TTL Benar Sesuai Arsip Sekolah"
                      value={skSiswa.ttlBenar}
                      onChange={(v) => setSkSiswa({ ...skSiswa, ttlBenar: v })}
                    />
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="NISN"
                        value={skSiswa.nisn}
                        onChange={(v) => setSkSiswa({ ...skSiswa, nisn: v })}
                      />
                      <InputField
                        label="Tempat, Tanggal Lahir"
                        value={skSiswa.tempatTanggalLahir}
                        onChange={(v) => setSkSiswa({ ...skSiswa, tempatTanggalLahir: v })}
                      />
                    </div>
                    <InputField
                      label="Nama Orang Tua"
                      value={skSiswa.namaOrangTua}
                      onChange={(v) => setSkSiswa({ ...skSiswa, namaOrangTua: v.toUpperCase() })}
                    />
                    <InputField
                      label="Alamat"
                      value={skSiswa.alamat}
                      onChange={(v) => setSkSiswa({ ...skSiswa, alamat: v })}
                    />
                    {skSiswa.template === 'tidak-ada-skl' && (
                      <TextAreaField
                        label="Isi Keterangan Tidak Ada SKHU / SKL"
                        rows={5}
                        value={skSiswa.isiTidakAdaSkhu ?? DEFAULT_TIDAK_ADA_SKHU}
                        onChange={(v) => setSkSiswa({ ...skSiswa, isiTidakAdaSkhu: v })}
                      />
                    )}
                  </>
                )}

                {skSiswa.template === 'lomba' && (
                  <>
                    <InputField
                      label="Kelas"
                      value={skSiswa.kelas}
                      onChange={(v) => setSkSiswa({ ...skSiswa, kelas: v })}
                    />
                    <TextAreaField
                      label="Poin 2 (Keperluan Lomba)"
                      value={skSiswa.keperluanLomba}
                      onChange={(v) => setSkSiswa({ ...skSiswa, keperluanLomba: v })}
                    />
                  </>
                )}

                {skSiswa.template === 'penerimaan' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Agama"
                        value={skSiswa.agama}
                        onChange={(v) => setSkSiswa({ ...skSiswa, agama: v })}
                      />
                      <InputField
                        label="Jenis Kelamin"
                        value={skSiswa.jenisKelamin}
                        onChange={(v) => setSkSiswa({ ...skSiswa, jenisKelamin: v })}
                      />
                    </div>
                    <InputField
                      label="Sekolah Asal"
                      value={skSiswa.sekolahAsal}
                      onChange={(v) => setSkSiswa({ ...skSiswa, sekolahAsal: v })}
                    />
                    <InputField
                      label="Diterima di Kelas"
                      value={skSiswa.diterimaDiKelas}
                      onChange={(v) => setSkSiswa({ ...skSiswa, diterimaDiKelas: v })}
                    />
                  </>
                )}

                {skSiswa.template === 'kehilangan' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="No. KIP"
                        value={skSiswa.noKip}
                        onChange={(v) => setSkSiswa({ ...skSiswa, noKip: v })}
                      />
                      <InputField
                        label="No. Rekening BRI"
                        value={skSiswa.noRekeningBri}
                        onChange={(v) => setSkSiswa({ ...skSiswa, noRekeningBri: v })}
                      />
                    </div>
                    <InputField
                      label="Penandatangan (A.n Kepala)"
                      value={skSiswa.tandaTanganWakaNama}
                      onChange={(v) => setSkSiswa({ ...skSiswa, tandaTanganWakaNama: v })}
                    />
                  </>
                )}
              </>
            )}

            {menu === 'surat-kuasa' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Nomor Surat"
                    value={kuasa.nomorSurat}
                    onChange={(v) => setKuasa({ ...kuasa, nomorSurat: v })}
                    supportSelectionBold
                  />
                  <InputField
                    label="Tanggal Surat"
                    type="date"
                    value={kuasa.tanggalSurat}
                    onChange={(v) => setKuasa({ ...kuasa, tanggalSurat: v })}
                  />
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-bold uppercase text-emerald-700 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    Pihak Pertama (Pemberi Kuasa)
                  </p>
                  <InputField
                    label="Nama"
                    value={kuasa.pemberiNama}
                    onChange={(v) => setKuasa({ ...kuasa, pemberiNama: v })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <InputField
                      label="NIP / NIK"
                      value={kuasa.pemberiNip}
                      onChange={(v) => setKuasa({ ...kuasa, pemberiNip: v })}
                    />
                    <InputField
                      label="Jabatan"
                      value={kuasa.pemberiJabatan}
                      onChange={(v) => setKuasa({ ...kuasa, pemberiJabatan: v })}
                    />
                  </div>
                  <InputField
                    label="Alamat"
                    value={kuasa.pemberiAlamat}
                    onChange={(v) => setKuasa({ ...kuasa, pemberiAlamat: v })}
                  />
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-bold uppercase text-sky-700 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    Pihak Kedua (Penerima Kuasa)
                  </p>
                  <InputField
                    label="Nama"
                    value={kuasa.penerimaNama}
                    onChange={(v) => setKuasa({ ...kuasa, penerimaNama: v })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <InputField
                      label="NIP / NIK"
                      value={kuasa.penerimaNip}
                      onChange={(v) => setKuasa({ ...kuasa, penerimaNip: v })}
                    />
                    <InputField
                      label="Jabatan"
                      value={kuasa.penerimaJabatan}
                      onChange={(v) => setKuasa({ ...kuasa, penerimaJabatan: v })}
                    />
                  </div>
                  <InputField
                    label="Alamat"
                    value={kuasa.penerimaAlamat}
                    onChange={(v) => setKuasa({ ...kuasa, penerimaAlamat: v })}
                  />
                </div>
                <TextAreaField
                  label="Isi / Keperluan Kuasa"
                  value={kuasa.isiKuasa}
                  onChange={(v) => setKuasa({ ...kuasa, isiKuasa: v })}
                />
              </>
            )}

            {menu === 'surat-keterangan-pip' && (
              <PipKeteranganForm data={pipKet} onChange={setPipKet} />
            )}

            {menu === 'sk-kepala-sekolah' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Pilih Dokumen / Lampiran SK Kepala Sekolah
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        ['sk-pengangkatan', 'SK Pengangkatan PTT'],
                        ['rincian-tugas-ptt', 'Lampiran Rincian Tugas'],
                        ['daftar-urut-nip', 'Daftar Urut NIP Dinas'],
                      ] as Array<[SkKepalaSekolahData['activeDoc'], string]>
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSkKepsek({ ...skKepsek, activeDoc: key })}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold border text-center transition cursor-pointer ${
                          skKepsek.activeDoc === key
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {skKepsek.activeDoc === 'sk-pengangkatan' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Nomor SK"
                        value={skKepsek.nomorSurat}
                        onChange={(v) => setSkKepsek({ ...skKepsek, nomorSurat: v })}
                        supportSelectionBold
                      />
                      <InputField
                        label="Tanggal Ditetapkan"
                        type="date"
                        value={skKepsek.tanggalSurat}
                        onChange={(v) => setSkKepsek({ ...skKepsek, tanggalSurat: v })}
                      />
                    </div>
                    <InputField
                      label="Tentang"
                      value={skKepsek.tentang}
                      onChange={(v) => setSkKepsek({ ...skKepsek, tentang: v })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Nama Pegawai"
                        value={skKepsek.nama}
                        onChange={(v) => setSkKepsek({ ...skKepsek, nama: v })}
                      />
                      <InputField
                        label="Tempat, Tanggal Lahir"
                        value={skKepsek.ttl}
                        onChange={(v) => setSkKepsek({ ...skKepsek, ttl: v })}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Pendidikan / Jurusan"
                        value={skKepsek.pendidikan}
                        onChange={(v) => setSkKepsek({ ...skKepsek, pendidikan: v })}
                      />
                      <InputField
                        label="Ditetapkan di"
                        value={skKepsek.ditetapkanDi}
                        onChange={(v) => setSkKepsek({ ...skKepsek, ditetapkanDi: v })}
                      />
                    </div>
                    <InputField
                      label="Alamat"
                      value={skKepsek.alamat}
                      onChange={(v) => setSkKepsek({ ...skKepsek, alamat: v })}
                    />
                    <TextAreaField
                      label="Menimbang"
                      rows={3}
                      value={skKepsek.menimbang}
                      onChange={(v) => setSkKepsek({ ...skKepsek, menimbang: v })}
                    />
                    <TextAreaField
                      label="Mengingat"
                      rows={3}
                      value={skKepsek.mengingat}
                      onChange={(v) => setSkKepsek({ ...skKepsek, mengingat: v })}
                    />
                    <TextAreaField
                      label="KESATU"
                      rows={2}
                      value={skKepsek.kesatu}
                      onChange={(v) => setSkKepsek({ ...skKepsek, kesatu: v })}
                    />
                  </>
                ) : skKepsek.activeDoc === 'rincian-tugas-ptt' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputField
                        label="Nomor Lampiran"
                        value={skKepsek.lampiranNomor}
                        onChange={(v) => setSkKepsek({ ...skKepsek, lampiranNomor: v })}
                      />
                      <InputField
                        label="Tanggal Lampiran"
                        value={skKepsek.lampiranTanggal}
                        onChange={(v) => setSkKepsek({ ...skKepsek, lampiranTanggal: v })}
                      />
                    </div>
                    <InputField
                      label="Tentang"
                      value={skKepsek.lampiranTentang}
                      onChange={(v) => setSkKepsek({ ...skKepsek, lampiranTentang: v })}
                    />
                    <div className="space-y-2 border-t border-slate-200 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          Daftar Rincian Tugas ({skKepsek.rincianRows.length} Pegawai)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSkKepsek({
                              ...skKepsek,
                              rincianRows: [
                                ...skKepsek.rincianRows,
                                {
                                  id: `rt-${Date.now()}`,
                                  nama: '',
                                  nip: '-',
                                  pendidikan: 'SMA',
                                  jabatan: 'PTT',
                                  tmt: '-',
                                  tugas: '',
                                },
                              ],
                            })
                          }
                          className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Tambah Baris
                        </button>
                      </div>
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {skKepsek.rincianRows.map((row, idx) => (
                          <div
                            key={row.id}
                            className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-500">
                                #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSkKepsek({
                                    ...skKepsek,
                                    rincianRows: skKepsek.rincianRows.filter((_, i) => i !== idx),
                                  })
                                }
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                placeholder="Nama"
                                value={row.nama}
                                onChange={(e) => {
                                  const next = [...skKepsek.rincianRows];
                                  next[idx] = { ...row, nama: e.target.value };
                                  setSkKepsek({ ...skKepsek, rincianRows: next });
                                }}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                placeholder="NIP"
                                value={row.nip}
                                onChange={(e) => {
                                  const next = [...skKepsek.rincianRows];
                                  next[idx] = { ...row, nip: e.target.value };
                                  setSkKepsek({ ...skKepsek, rincianRows: next });
                                }}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              <input
                                type="text"
                                placeholder="Pendidikan"
                                value={row.pendidikan}
                                onChange={(e) => {
                                  const next = [...skKepsek.rincianRows];
                                  next[idx] = { ...row, pendidikan: e.target.value };
                                  setSkKepsek({ ...skKepsek, rincianRows: next });
                                }}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                placeholder="Jabatan"
                                value={row.jabatan}
                                onChange={(e) => {
                                  const next = [...skKepsek.rincianRows];
                                  next[idx] = { ...row, jabatan: e.target.value };
                                  setSkKepsek({ ...skKepsek, rincianRows: next });
                                }}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                placeholder="TMT"
                                value={row.tmt}
                                onChange={(e) => {
                                  const next = [...skKepsek.rincianRows];
                                  next[idx] = { ...row, tmt: e.target.value };
                                  setSkKepsek({ ...skKepsek, rincianRows: next });
                                }}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                            </div>
                            <textarea
                              rows={2}
                              placeholder="Tugas yang diberikan"
                              value={row.tugas}
                              onChange={(e) => {
                                const next = [...skKepsek.rincianRows];
                                next[idx] = { ...row, tugas: e.target.value };
                                setSkKepsek({ ...skKepsek, rincianRows: next });
                              }}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 border-t border-slate-200 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Daftar Urut NIP Dari Dinas ({(skKepsek.daftarUrutRows || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSkKepsek({
                            ...skKepsek,
                            daftarUrutRows: [
                              ...(skKepsek.daftarUrutRows || []),
                              { id: `du-${Date.now()}`, nama: '', nip: '' },
                            ],
                          })
                        }
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Baris
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {(skKepsek.daftarUrutRows || []).map((row, idx) => (
                        <div key={row.id} className="grid grid-cols-12 gap-1.5 items-center">
                          <span className="col-span-1 text-xs text-slate-500 text-center">
                            {idx + 1}.
                          </span>
                          <input
                            type="text"
                            placeholder="Nama"
                            value={row.nama}
                            onChange={(e) => {
                              const next = [...(skKepsek.daftarUrutRows || [])];
                              next[idx] = { ...row, nama: e.target.value };
                              setSkKepsek({ ...skKepsek, daftarUrutRows: next });
                            }}
                            className="col-span-6 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          />
                          <input
                            type="text"
                            placeholder="NIP"
                            value={row.nip}
                            onChange={(e) => {
                              const next = [...(skKepsek.daftarUrutRows || [])];
                              next[idx] = { ...row, nip: e.target.value };
                              setSkKepsek({ ...skKepsek, daftarUrutRows: next });
                            }}
                            className="col-span-4 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setSkKepsek({
                                ...skKepsek,
                                daftarUrutRows: (skKepsek.daftarUrutRows || []).filter(
                                  (_, i) => i !== idx,
                                ),
                              })
                            }
                            className="col-span-1 p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {menu === 'surat-kuasa-pip' && <PipKuasaForm data={pipKuasa} onChange={setPipKuasa} />}

            {/* Bagian Kepala Sekolah yang bisa diedit untuk semua surat */}
            <div className="pt-3 mt-3 border-t border-slate-200 space-y-2.5 bg-slate-50 p-3 rounded-xl">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Edit Penandatangan / Kepala Sekolah
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InputField
                  label="Jabatan Kepala Sekolah"
                  value={settings.principalTitle}
                  onChange={(v) => onUpdateSettings({ ...settings, principalTitle: v })}
                />
                <InputField
                  label="Kota Tanda Tangan"
                  value={settings.city}
                  onChange={(v) => onUpdateSettings({ ...settings, city: v })}
                />
              </div>
              <InputField
                label="Nama Kepala Sekolah"
                value={settings.principalName}
                onChange={(v) => onUpdateSettings({ ...settings, principalName: v })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InputField
                  label="Pangkat / Golongan"
                  value={settings.principalRank || ''}
                  onChange={(v) => onUpdateSettings({ ...settings, principalRank: v })}
                />
                <InputField
                  label="NIP Kepala Sekolah"
                  value={settings.principalNip}
                  onChange={(v) => onUpdateSettings({ ...settings, principalNip: v })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Live A4 Preview */}
        <div
          className={`${
            editMode ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
          } bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs text-slate-900 print-clean-sheet`}
        >
          <div style={{ fontFamily: 'Arial, Helvetica, sans-serif' }} className="text-[12pt] leading-relaxed">
            <div className="mb-5">
              <div className="relative flex items-center justify-center pb-1.5 min-h-[112px]">
                <img
                  src="/logo-kediri.png"
                  alt="Logo Kabupaten Kediri"
                  className="w-24 h-26 object-contain sm:absolute sm:left-3"
                />
                <div className="text-center leading-[1.22] sm:pl-20">
                  <p className="font-normal text-[14pt] uppercase tracking-[0.06em]">
                    {settings.schoolHeaderLine1}
                  </p>
                  <p className="font-bold text-[16pt] uppercase">{settings.schoolHeaderLine2}</p>
                  <p className="font-bold text-[16pt] uppercase">{settings.schoolName}</p>
                  <p className="font-normal text-[10pt]">{settings.schoolAddress}</p>
                  <p className="font-normal text-[10pt]">{settings.schoolNssNpsn}</p>
                  <p className="font-normal text-[10pt]">
                    {/^website\s*:/i.test(settings.schoolContact)
                      ? settings.schoolContact
                      : `Website : ${settings.schoolContact}`}
                  </p>
                </div>
              </div>
              <div className="border-t border-slate-900" />
              <div className="border-t-[3px] border-slate-900 mt-[2px]" />
            </div>

            {menu === 'surat-keterangan-guru' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">SURAT KETERANGAN</h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={skGuru.nomorSurat} />
                  </p>
                </div>
                <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
                <PreviewRows
                  rows={[
                    ['Nama', skGuru.pejabatNama],
                    ['N I P', skGuru.pejabatNip],
                    ['Pangkat Gol. Ruang', skGuru.pejabatPangkat],
                    ['Jabatan', skGuru.pejabatJabatan],
                  ]}
                />
                <p className="mt-3 mb-2">Dengan ini menerangkan bahwa :</p>
                <PreviewRows
                  rows={[
                    ['Nama / NIP', `${skGuru.nama} / ${skGuru.nip}`],
                    ['Pangkat / Gol. Ruang', skGuru.pangkatGolongan],
                    ['Jabatan', skGuru.jabatan],
                    ['Unit Kerja', skGuru.unitKerja],
                  ]}
                />
                <p
                  className={`mt-4 ${skGuru.boldBody ? 'font-bold' : ''} ${
                    skGuru.centerBody ? 'text-center' : ''
                  }`}
                >
                  {skGuru.isiKeterangan}
                </p>
                <p className="mt-3">
                  Demikian Surat Keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.
                </p>
                <PreviewSignature settings={settings} tanggal={skGuru.tanggalSurat} />
              </>
            )}

            {menu === 'surat-tugas-guru' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">SURAT PERINTAH TUGAS</h3>
                  <p className="text-[12pt]">
                    No. : <FormattedNomorSurat text={stGuru.nomorSurat} />
                  </p>
                </div>
                {stGuru.dasarSurat && (
                  <div className="mb-3">
                    <p>Dasar &nbsp;&nbsp;&nbsp;&nbsp;:</p>
                    <p className="pl-12 text-justify">{stGuru.dasarSurat}</p>
                  </div>
                )}
                <p className="pl-12 mb-2 text-justify">
                  Yang bertanda tangan di bawah ini Kepala {settings.schoolName} Kabupaten Kediri,
                  dengan ini memberi tugas kepada :
                </p>
                <div className="pl-14">
                  {stGuru.teachers.map((t) => (
                    <div key={t.id} className="mb-2">
                      <PreviewRows
                        labelWidthClass="w-40 min-w-[160px]"
                        rows={[
                          ['N a m a', t.nama],
                          ['N I P', t.nip],
                          ['Pangkat/Gol.Ruang', t.pangkatGolongan],
                          ['Jabatan', t.jabatan],
                        ]}
                      />
                    </div>
                  ))}
                  <PreviewRows
                    labelWidthClass="w-40 min-w-[160px]"
                    rows={[['Unit kerja', stGuru.unitKerja]]}
                  />
                </div>
                <p className="mt-3">U n t u k &nbsp;&nbsp;:</p>
                <div
                  className={`pl-8 mt-1 flex gap-2 ${stGuru.boldTugas ? 'font-bold' : ''} ${
                    stGuru.centerTugas ? 'justify-center text-center pl-0' : ''
                  }`}
                >
                  <span>1.</span>
                  <span className="text-justify">{stGuru.tugas}</span>
                </div>
                <div className="pl-14 my-2">
                  <PreviewRows
                    labelWidthClass="w-40 min-w-[160px]"
                    rows={[
                      ['Hari / Tanggal', stGuru.hariTanggal],
                      ['Jam', stGuru.jam],
                      ['Tempat', stGuru.tempat],
                    ]}
                  />
                </div>
                <div className="pl-8 flex gap-2">
                  <span>2.</span>
                  <span>Melaksanakan tugas ini dengan penuh tanggung jawab</span>
                </div>
                <div className="pl-8 flex gap-2">
                  <span>3.</span>
                  <span>Melaporkan Hasil Kegiatan</span>
                </div>
                <p className="mt-4 text-justify">
                  Demikian Surat Tugas ini dibuat untuk dilaksanakan dan dipergunakan sebagaimana
                  mestinya. Apabila dikemudian hari terdapat kekeliruan dalam Surat ini, akan
                  diadakan perbaikan.
                </p>
                <PreviewSignature settings={settings} tanggal={stGuru.tanggalSurat} />
              </>
            )}

            {menu === 'surat-pengantar' && (
              <>
                <div className="flex justify-end mb-4">
                  <div className="w-64 text-[12pt] leading-snug">
                    <p className="text-right mb-3">
                      {settings.city}, {formatIndoDatePreview(pengantar.tanggalSurat)}
                    </p>
                    <p>Kepada :</p>
                    <p className="whitespace-pre-line">Yth. {pengantar.kepadaYth}</p>
                    {pengantar.tujuanAlamat && <p>{pengantar.tujuanAlamat}</p>}
                    <p>Di –</p>
                    <p className="pl-10">{pengantar.tujuanKota}</p>
                  </div>
                </div>
                <div className="text-center mb-4">
                  <h3 className="font-bold text-[14pt] underline uppercase">
                    S U R A T - P E N G A N T A R
                  </h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={pengantar.nomorSurat} />
                  </p>
                </div>
                <table className="w-full border-collapse border border-slate-900 text-xs mb-10">
                  <thead>
                    <tr className="border-b border-slate-900">
                      <th className="border-r border-slate-900 px-2 py-2 text-center w-10 font-normal">
                        No.
                      </th>
                      <th className="border-r border-slate-900 px-2 py-2 text-center font-normal">
                        URAIAN
                      </th>
                      <th className="border-r border-slate-900 px-2 py-2 text-center w-24 font-normal">
                        JUMLAH
                      </th>
                      <th className="px-2 py-2 text-center w-44 font-normal">KETERANGAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pengantar.rows.map((r, idx) => (
                      <tr key={r.id}>
                        <td className="border-r border-slate-900 px-2 py-2 text-center align-top">
                          {idx + 1}.
                        </td>
                        <td className="border-r border-slate-900 px-3 py-2 align-top whitespace-pre-line">
                          {r.uraian || '-'}
                        </td>
                        <td className="border-r border-slate-900 px-2 py-2 text-center align-top whitespace-pre-line">
                          {r.jumlah || '-'}
                        </td>
                        <td className="px-2 py-2 align-top whitespace-pre-line">
                          {r.keterangan || ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="grid grid-cols-2 gap-8 text-[12pt]">
                  <div>
                    <p>Diterima Tgl __________________</p>
                    <p>Yang Menerima,</p>
                    <div className="h-16" />
                    <p>_____________________</p>
                  </div>
                  <div className="pl-10">
                    <p>Mengetahui,</p>
                    <p>{settings.principalTitle}</p>
                    <div className="h-16" />
                    <p>{settings.principalName}</p>
                    {settings.principalRank && <p>{settings.principalRank}</p>}
                    <p>{settings.principalNip}</p>
                  </div>
                </div>
              </>
            )}

            {menu === 'sppd' && (
              <>
                <h3 className="text-center font-bold text-[14pt] uppercase mb-4">
                  SURAT PERINTAH PERJALANAN DINAS
                </h3>
                <table className="w-full border-collapse border border-slate-900 text-xs mb-2">
                  <tbody>
                    <tr>
                      <td className="border border-slate-900 p-1.5 w-8 text-center">1.</td>
                      <td className="border border-slate-900 p-1.5 w-72">
                        Pejabat yang berwenang memberi perintah
                      </td>
                      <td className="border border-slate-900 p-1.5">{sppd.pejabatBerwenang}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">2.</td>
                      <td className="border border-slate-900 p-1.5">
                        Nama Pegawai yang diperintah
                      </td>
                      <td className="border border-slate-900 p-1.5 font-semibold">
                        {sppd.namaPegawai}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">3.</td>
                      <td className="border border-slate-900 p-1.5">
                        a. Pangkat dan Golongan
                        <br />
                        b. Jabatan
                        <br />
                        c. Tingkat menurut peraturan perjalanan dinas
                      </td>
                      <td className="border border-slate-900 p-1.5">
                        a. {sppd.pangkatGolongan}
                        <br />
                        b. {sppd.jabatan}
                        <br />
                        c. {sppd.tingkatPerjalanan || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">4.</td>
                      <td className="border border-slate-900 p-1.5">Maksud Perjalanan Dinas</td>
                      <td className="border border-slate-900 p-1.5">{sppd.maksudPerjalanan}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">5.</td>
                      <td className="border border-slate-900 p-1.5">
                        Alat angkut yang dipergunakan
                      </td>
                      <td className="border border-slate-900 p-1.5">{sppd.alatAngkut}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">6.</td>
                      <td className="border border-slate-900 p-1.5">
                        a. Tempat berangkat
                        <br />
                        b. Tempat Tujuan
                      </td>
                      <td className="border border-slate-900 p-1.5">
                        a. {sppd.tempatBerangkat}
                        <br />
                        b. {sppd.tempatTujuan}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">7.</td>
                      <td className="border border-slate-900 p-1.5">
                        a. Lamanya perjalanan dinas
                        <br />
                        b. Tanggal berangkat
                        <br />
                        c. Tanggal harus kembali / Tiba di tempat baru *)
                      </td>
                      <td className="border border-slate-900 p-1.5">
                        a. {sppd.lamanya}
                        <br />
                        b. {sppd.tanggalBerangkat}
                        <br />
                        c. {sppd.tanggalKembali}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">8.</td>
                      <td className="border border-slate-900 p-1.5">Pengikut</td>
                      <td className="border border-slate-900 p-1.5">{sppd.pengikut || '-'}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">9.</td>
                      <td className="border border-slate-900 p-1.5">
                        Pembebanan anggaran :
                        <br />
                        a. Instansi
                        <br />
                        b. Fungsi/Sub Fungsi/Program/Kegiatan/MAK
                      </td>
                      <td className="border border-slate-900 p-1.5">
                        <br />
                        a. {sppd.instansi || '-'}
                        <br />
                        b. {sppd.mataAnggaran || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 p-1.5 text-center">10.</td>
                      <td className="border border-slate-900 p-1.5">Keterangan lain-lain</td>
                      <td className="border border-slate-900 p-1.5">{sppd.keteranganLain || '-'}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="text-[11px] italic">*) Coret yang tidak perlu</p>
                <PreviewSignature settings={settings} tanggal={sppd.tanggalDikeluarkan} />
              </>
            )}

            {menu === 'surat-tugas-siswa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">SURAT TUGAS SISWA</h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={stSiswa.nomorSurat} />
                  </p>
                </div>
                {stSiswa.dasarSurat && (
                  <p className="mb-3">
                    <strong>Dasar :</strong> {stSiswa.dasarSurat}
                  </p>
                )}
                <p className="mb-3">
                  Kepala {settings.schoolName} menugaskan kepada nama-nama siswa berikut ini:
                </p>
                <table className="w-full border-collapse border border-slate-900 text-xs mb-4">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-900 px-2 py-1 text-center w-10">No.</th>
                      <th className="border border-slate-900 px-2 py-1 text-left">Nama Siswa</th>
                      <th className="border border-slate-900 px-2 py-1 text-center w-28">NISN</th>
                      <th className="border border-slate-900 px-2 py-1 text-center w-20">Kelas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stSiswa.students.map((s, idx) => (
                      <tr key={s.id}>
                        <td className="border border-slate-900 px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-slate-900 px-2 py-1">{s.nama || '-'}</td>
                        <td className="border border-slate-900 px-2 py-1 text-center">
                          {s.nisn || '-'}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-center">
                          {s.kelas || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PreviewRows
                  rows={[
                    ['Kegiatan', stSiswa.kegiatan],
                    ['Hari / Tanggal', stSiswa.hariTanggal],
                    ['Waktu', stSiswa.waktu],
                    ['Tempat', stSiswa.tempat],
                    [
                      'Guru Pembimbing',
                      `${stSiswa.pembimbing}${
                        stSiswa.nipPembimbing ? ` (${stSiswa.nipPembimbing})` : ''
                      }`,
                    ],
                  ]}
                />
                <p className="mt-3">
                  Demikian surat tugas ini dibuat untuk dilaksanakan dengan sebaik-baiknya serta
                  menjaga nama baik sekolah.
                </p>
                <PreviewSignature settings={settings} tanggal={stSiswa.tanggalSurat} />
              </>
            )}

            {menu === 'surat-rekomendasi-siswa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">SURAT REKOMENDASI</h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={rekomendasiSiswa.nomorSurat} />
                  </p>
                </div>
                <p className="mb-2">Yang bertanda tangan di bawah ini :</p>
                <PreviewRows
                  rows={[
                    ['Nama', rekomendasiSiswa.pejabatNama],
                    ['N I P', rekomendasiSiswa.pejabatNip],
                    ['Pangkat Gol. Ruang', rekomendasiSiswa.pejabatPangkat],
                    ['Jabatan', rekomendasiSiswa.pejabatJabatan],
                    ['Unit Kerja', rekomendasiSiswa.unitKerja],
                    ['Alamat Sekolah', rekomendasiSiswa.alamatSekolah],
                    ['Akreditasi Tapel 2025/2026', rekomendasiSiswa.akreditasi],
                    ['Jumlah Rombel Kelas 9 Th. 2025/2026', rekomendasiSiswa.jumlahRombel],
                  ]}
                />
                <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
                <PreviewRows
                  rows={[
                    ['Nama', rekomendasiSiswa.nama],
                    ['Tempat/Tanggal lahir', rekomendasiSiswa.tempatTanggalLahir],
                    ['Nomor Induk Sekolah Nasional', rekomendasiSiswa.nisn],
                    ['Kelas', rekomendasiSiswa.kelas],
                    ['Nama Orangtua', rekomendasiSiswa.namaOrangTua],
                    ['Alamat', rekomendasiSiswa.alamat],
                  ]}
                />
                <p className="mt-3 text-justify">{rekomendasiSiswa.isiRekomendasi}</p>
                <p className="mt-3">
                  Demikian Surat Keterangan ini dibuat untuk dipergunakan dengan semestinya.
                </p>
                <PreviewSignature settings={settings} tanggal={rekomendasiSiswa.tanggalSurat} />
              </>
            )}

            {menu === 'surat-keterangan-siswa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">
                    {skSiswa.template === 'penerimaan'
                      ? 'SURAT KETERANGAN PENERIMAAN SISWA'
                      : skSiswa.template === 'kehilangan'
                        ? 'SURAT KETERANGAN KEHILANGAN'
                        : 'SURAT KETERANGAN'}
                  </h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={skSiswa.nomorSurat} />
                  </p>
                </div>

                {skSiswa.template === 'lomba' && (
                  <>
                    <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.pejabatNama],
                        ['N I P', skSiswa.pejabatNip],
                        ['Pangkat Gol. Ruang', skSiswa.pejabatPangkat],
                        ['Jabatan', skSiswa.pejabatJabatan],
                        ['Unit Kerja', skSiswa.unitKerja],
                      ]}
                    />
                    <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.nama],
                        ['Tempat, tanggal lahir', skSiswa.tempatTanggalLahir],
                        ['Nomor Induk Sekolah Nasional', skSiswa.nisn],
                        ['Nama Orang Tua', skSiswa.namaOrangTua],
                        ['Alamat', skSiswa.alamat],
                        ['Kelas', skSiswa.kelas],
                        ['Asal Sekolah', settings.schoolName],
                      ]}
                    />
                    <p className="mt-3">
                      1. Benar Merupakan peserta didik berstatus aktif dari {settings.schoolName}
                    </p>
                    <p>2. {skSiswa.keperluanLomba}</p>
                    <p className="mt-3">
                      Demikian Surat Keterangan ini dibuat dengan sebenarnya tanpa ada paksaan dari
                      pihak manapun.
                    </p>
                  </>
                )}

                {skSiswa.template === 'penerimaan' && (
                  <>
                    <p className="mb-2">
                      Yang bertanda tangan di bawah ini Kepala Sekolah {settings.schoolName}
                    </p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.pejabatNama],
                        ['NIP', skSiswa.pejabatNip],
                        ['Jabatan', skSiswa.pejabatJabatan],
                        ['NUPTK', skSiswa.pejabatNuptk],
                        ['Pangkat, Gol. Ruang', skSiswa.pejabatPangkat],
                        ['Unit Kerja', skSiswa.unitKerja],
                        ['Kabupaten', 'Kediri'],
                        ['Provinsi', 'Jawa Timur'],
                      ]}
                    />
                    <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada Siswa :</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.nama],
                        ['Tempat, tanggal lahir', skSiswa.tempatTanggalLahir],
                        ['Nomor Induk Sekolah Nasional', skSiswa.nisn],
                        ['Agama', skSiswa.agama],
                        ['Jenis Kelamin', skSiswa.jenisKelamin],
                        ['Nama Orang Tua', skSiswa.namaOrangTua],
                        ['Alamat', skSiswa.alamat],
                        ['Sekolah Asal', skSiswa.sekolahAsal],
                        ['Diterima dikelas', skSiswa.diterimaDiKelas],
                      ]}
                    />
                    <p className="mt-3">
                      Sesuai dengan permohonan pindah sekolah orang tua / wali siswa, bahwa yang
                      bersangkutan telah Diterima sebagai siswa di {settings.schoolName} Kabupaten
                      Kediri.
                    </p>
                    <p className="mt-2">
                      Demikian surat keterangan ini di buat, untuk dapat dipergunakan sebagaimana
                      mestinya.
                    </p>
                  </>
                )}

                {skSiswa.template === 'tidak-ada-skl' && (
                  <>
                    <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
                    <PreviewRows
                      rows={[
                        ['N a m a', skSiswa.pejabatNama],
                        ['N I P', skSiswa.pejabatNip],
                        ['Pangkat Gol.Ruang', skSiswa.pejabatPangkat],
                        ['Jabatan', skSiswa.pejabatJabatan],
                        ['Unit Kerja', skSiswa.unitKerja],
                        ['NPSN', '20511931'],
                        ['Kabupaten', 'Kediri'],
                        ['Provinsi', 'Jawa Timur'],
                      ]}
                    />
                    <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
                    <PreviewRows
                      rows={[
                        ['N a m a', skSiswa.nama],
                        ['Nomor Induk Sekolah Nasional', skSiswa.nisn],
                        ['Tempat dan Tanggal Lahir', skSiswa.tempatTanggalLahir],
                        ['Nama Orangtua', skSiswa.namaOrangTua],
                        ['Alamat', skSiswa.alamat],
                        ['Asal Sekolah', settings.schoolName],
                      ]}
                    />
                    <p className="mt-3">
                      {skSiswa.isiTidakAdaSkhu ?? DEFAULT_TIDAK_ADA_SKHU}
                    </p>
                    <p className="mt-3">
                      Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan
                      sebagaimana mestinya.
                    </p>
                  </>
                )}

                {skSiswa.template === 'kehilangan' && (
                  <>
                    <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
                    <PreviewRows
                      rows={[
                        ['N a m a', skSiswa.pejabatNama],
                        ['N I P', skSiswa.pejabatNip],
                        ['Pangkat Gol.Ruang', skSiswa.pejabatPangkat],
                        ['Jabatan', skSiswa.pejabatJabatan],
                        ['Unit Kerja', skSiswa.unitKerja],
                        ['NPSN', '20511931'],
                        ['Kabupaten', 'Kediri'],
                        ['Provinsi', 'Jawa Timur'],
                      ]}
                    />
                    <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
                    <PreviewRows
                      rows={[
                        ['N a m a', skSiswa.nama],
                        ['Nomor Induk Sekolah Nasional', skSiswa.nisn],
                        ['Tempat dan Tanggal Lahir', skSiswa.tempatTanggalLahir],
                        ['Nama Orangtua', skSiswa.namaOrangTua],
                        ['Alamat', skSiswa.alamat],
                        ['No. KIP', skSiswa.noKip],
                        ['Asal Sekolah', settings.schoolName],
                      ]}
                    />
                    <p className="mt-3">
                      Adalah benar siswa {settings.schoolName} yang telah kehilangan Buku Tabungan
                      Kartu Indonesia Pintar (KIP) dari Bank BRI dengan nomer rekening{' '}
                      {skSiswa.noRekeningBri}.
                    </p>
                    <p className="mt-2">
                      Sehubungan dengan hal tersebut, Buku Tabungan KIP dinyatakan hilang dan surat
                      keterangan ini dibuat untuk keperluan pengurusan penggantian Buku Tabungan
                      serta pencairan dana KIP.
                    </p>
                    <p className="mt-2">
                      Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan
                      sebagaimana mestinya.
                    </p>
                  </>
                )}

                {skSiswa.template === 'penulisan-ijazah' && (
                  <>
                    <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.pejabatNama],
                        ['N I P', skSiswa.pejabatNip],
                        ['Jabatan', skSiswa.pejabatJabatan],
                        ['Unit Kerja', skSiswa.unitKerja],
                      ]}
                    />
                    <p className="mt-3 mb-2">Dengan ini menerangkan bahwa :</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skSiswa.nama],
                        ['Nomor Induk', skSiswa.nomorInduk],
                        ['Nomor Peserta', skSiswa.nomorPeserta],
                        ['Tempat, Tanggal Lahir', skSiswa.tempatTanggalLahir],
                        ['Tahun Lulus', skSiswa.tahunLulus],
                      ]}
                    />
                    <p className="mt-3">
                      Adalah benar bahwa nama tersebut di atas merupakan lulusan{' '}
                      {settings.schoolName}. Berdasarkan pemeriksaan terhadap dokumen dan arsip
                      administrasi sekolah, terdapat kesalahan penulisan tempat dan tanggal lahir
                      pada ijazah yang bersangkutan.
                    </p>
                    <p className="mt-2">Adapun perbedaan data tersebut adalah sebagai berikut:</p>
                    <p className="font-bold mt-2">Data yang tercantum pada Ijazah :</p>
                    <p className="pl-4">Tempat, Tanggal Lahir : {skSiswa.ttlIjazah}</p>
                    <p className="font-bold mt-2">
                      Data yang benar sesuai dengan arsip/dokumen administrasi sekolah :
                    </p>
                    <p className="pl-4">Tempat, Tanggal Lahir : {skSiswa.ttlBenar}</p>
                    <p className="mt-3">
                      Surat keterangan ini dibuat untuk digunakan sebagai dokumen pendukung dalam
                      proses pendaftaran / untuk keperluan melamar pekerjaan, serta untuk keperluan
                      administrasi lainnya yang memerlukan penjelasan mengenai perbedaan data
                      tempat dan tanggal lahir pada ijazah.
                    </p>
                    <p className="mt-2">
                      Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat
                      dipergunakan sebagaimana mestinya.
                    </p>
                  </>
                )}

                {skSiswa.tandaTanganAn ? (
                  <div className="mt-8 flex justify-end pr-6">
                    <div className="w-68 text-[12pt]">
                      <p>
                        {settings.city}, {formatIndoDatePreview(skSiswa.tanggalSurat)}
                      </p>
                      <p>A.n Kepala {settings.schoolName}</p>
                      <p>{skSiswa.tandaTanganWakaJabatan}</p>
                      <div className="h-16" />
                      <p className="font-bold">{skSiswa.tandaTanganWakaNama}</p>
                      <p>{skSiswa.tandaTanganWakaNip}</p>
                    </div>
                  </div>
                ) : (
                  <PreviewSignature settings={settings} tanggal={skSiswa.tanggalSurat} />
                )}
              </>
            )}

            {menu === 'surat-kuasa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-[14pt] underline uppercase">SURAT KUASA</h3>
                  <p className="text-[12pt]">
                    Nomor : <FormattedNomorSurat text={kuasa.nomorSurat} />
                  </p>
                </div>
                <p className="mb-2">Yang bertanda tangan di bawah ini:</p>
                <PreviewRows
                  rows={[
                    ['Nama', kuasa.pemberiNama],
                    ['NIP / Identitas', kuasa.pemberiNip],
                    ['Jabatan', kuasa.pemberiJabatan],
                    ['Alamat', kuasa.pemberiAlamat],
                  ]}
                />
                <p className="italic my-2">
                  Selanjutnya disebut sebagai PIHAK PERTAMA (Pemberi Kuasa).
                </p>
                <p className="mb-2">Dengan ini memberikan kuasa penuh kepada:</p>
                <PreviewRows
                  rows={[
                    ['Nama', kuasa.penerimaNama],
                    ['NIP / Identitas', kuasa.penerimaNip],
                    ['Jabatan', kuasa.penerimaJabatan],
                    ['Alamat', kuasa.penerimaAlamat],
                  ]}
                />
                <p className="italic my-2">
                  Selanjutnya disebut sebagai PIHAK KEDUA (Penerima Kuasa).
                </p>
                <p className="mt-3">Untuk keperluan / urusan: {kuasa.isiKuasa}</p>
                <p className="mt-3">
                  Demikian surat kuasa ini dibuat dengan sadar tanpa paksaan dari pihak manapun
                  untuk dapat dipergunakan sebagaimana mestinya.
                </p>
                <div className="mt-8 grid grid-cols-2 gap-8 text-[12pt]">
                  <div>
                    <p className="mt-5">Penerima Kuasa,</p>
                    <div className="h-16" />
                    <p className="font-bold">{kuasa.penerimaNama}</p>
                    {kuasa.penerimaNip && <p className="text-xs">{kuasa.penerimaNip}</p>}
                  </div>
                  <div>
                    <p>
                      {settings.city}, {formatIndoDatePreview(kuasa.tanggalSurat)}
                    </p>
                    <p>Pemberi Kuasa,</p>
                    <div className="h-16" />
                    <p className="font-bold">{kuasa.pemberiNama}</p>
                    {kuasa.pemberiNip && <p className="text-xs">{kuasa.pemberiNip}</p>}
                  </div>
                </div>
              </>
            )}

            {menu === 'surat-keterangan-pip' && (
              <PipKeteranganPreview data={pipKet} settings={settings} />
            )}

            {menu === 'sk-kepala-sekolah' && (
              <>
                {skKepsek.activeDoc === 'sk-pengangkatan' ? (
                  <div className="text-[12pt] leading-relaxed">
                    <div className="text-center mb-4">
                      <h3 className="font-bold text-[14pt] uppercase">KEPUTUSAN</h3>
                      <p className="font-bold text-[14pt] uppercase">
                        KEPALA {settings.schoolName} KABUPATEN KEDIRI
                      </p>
                      <p className="text-[12pt] mt-1">
                        NOMOR : <FormattedNomorSurat text={skKepsek.nomorSurat} />
                      </p>
                      <p className="font-bold uppercase mt-2">TENTANG</p>
                      <p className="font-bold uppercase">{skKepsek.tentang}</p>
                      <p className="font-bold uppercase">
                        {settings.schoolName} KABUPATEN KEDIRI
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex gap-3">
                        <span className="w-24 shrink-0 font-semibold">Menimbang :</span>
                        <span className="whitespace-pre-line">{skKepsek.menimbang}</span>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-24 shrink-0 font-semibold">Mengingat :</span>
                        <span className="whitespace-pre-line">{skKepsek.mengingat}</span>
                      </div>
                    </div>
                    <p className="text-center font-bold uppercase my-4">MEMUTUSKAN</p>
                    <PreviewRows
                      rows={[
                        ['Nama', skKepsek.nama],
                        ['Tempat, tanggal lahir', skKepsek.ttl],
                        ['Pendidikan / Jurusan', skKepsek.pendidikan],
                        ['Alamat', skKepsek.alamat],
                      ]}
                    />
                    <div className="space-y-2 mt-3">
                      {[
                        ['Menetapkan', skKepsek.menetapkan],
                        ['KESATU', skKepsek.kesatu],
                        ['KEDUA', skKepsek.kedua],
                        ['KETIGA', skKepsek.ketiga],
                        ['KEEMPAT', skKepsek.keempat],
                      ].map(([label, val]) => (
                        <div key={label} className="flex gap-3">
                          <span className="w-28 shrink-0 font-bold">{label} :</span>
                          <span className="text-justify">{val}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-8 flex justify-end pr-6">
                      <div className="w-68 text-[12pt]">
                        <p>Ditetapkan di : {skKepsek.ditetapkanDi || settings.city}</p>
                        <p>pada tanggal : {formatIndoDatePreview(skKepsek.tanggalSurat)}</p>
                        <p className="font-bold uppercase mt-1">
                          KEPALA {settings.schoolName}
                        </p>
                        <div className="h-16" />
                        <p className="font-bold">{settings.principalName}</p>
                        {settings.principalRank && <p>{settings.principalRank}</p>}
                        <p>{settings.principalNip}</p>
                      </div>
                    </div>
                  </div>
                ) : skKepsek.activeDoc === 'rincian-tugas-ptt' ? (
                  <div className="text-[11pt]">
                    <div className="flex justify-end mb-4">
                      <div className="w-full sm:w-[54%] text-[11pt] leading-snug">
                        <table>
                          <tbody>
                            <tr>
                              <td className="w-20 align-top py-0.5">Lampiran</td>
                              <td className="w-4 align-top py-0.5">:</td>
                              <td className="align-top py-0.5">
                                SK Kepala {settings.schoolName}
                              </td>
                            </tr>
                            <tr>
                              <td className="align-top py-0.5">Nomor</td>
                              <td className="align-top py-0.5">:</td>
                              <td className="align-top py-0.5">{skKepsek.lampiranNomor}</td>
                            </tr>
                            <tr>
                              <td className="align-top py-0.5">Tanggal</td>
                              <td className="align-top py-0.5">:</td>
                              <td className="align-top py-0.5">{skKepsek.lampiranTanggal}</td>
                            </tr>
                          </tbody>
                        </table>
                        <p className="mt-1">{skKepsek.lampiranTentang}</p>
                      </div>
                    </div>
                    <table className="w-full border-collapse border border-slate-900 text-[10pt]">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="border border-slate-900 px-1.5 py-2 text-center w-8">
                            NO
                          </th>
                          <th className="border border-slate-900 px-2 py-2 text-center">
                            N A M A
                          </th>
                          <th className="border border-slate-900 px-2 py-2 text-center">
                            N I P
                          </th>
                          <th className="border border-slate-900 px-1.5 py-2 text-center">
                            PENDIDIKAN
                          </th>
                          <th className="border border-slate-900 px-1.5 py-2 text-center">JBT</th>
                          <th className="border border-slate-900 px-1.5 py-2 text-center">
                            T M T
                          </th>
                          <th className="border border-slate-900 px-2 py-2 text-center">
                            TUGAS YANG DIBERIKAN
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {skKepsek.rincianRows.map((row, idx) => (
                          <tr key={row.id}>
                            <td className="border border-slate-900 px-1.5 py-1.5 text-center align-middle">
                              {idx + 1}.
                            </td>
                            <td className="border border-slate-900 px-2 py-1.5 font-semibold align-middle">
                              {row.nama || '-'}
                            </td>
                            <td className="border border-slate-900 px-2 py-1.5 text-center align-middle whitespace-nowrap">
                              {row.nip || '-'}
                            </td>
                            <td className="border border-slate-900 px-1.5 py-1.5 text-center align-middle">
                              {row.pendidikan || '-'}
                            </td>
                            <td className="border border-slate-900 px-1.5 py-1.5 text-center align-middle">
                              {row.jabatan || '-'}
                            </td>
                            <td className="border border-slate-900 px-1.5 py-1.5 text-center align-middle whitespace-nowrap">
                              {row.tmt || '-'}
                            </td>
                            <td className="border border-slate-900 px-2 py-1.5 align-top whitespace-pre-line">
                              {row.tugas || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-8 flex justify-end pr-6">
                      <div className="w-64 text-[12pt]">
                        <p>{settings.principalTitle},</p>
                        <div className="h-16" />
                        <p className="font-bold">{settings.principalName}</p>
                        {settings.principalRank && <p>{settings.principalRank}</p>}
                        <p>{settings.principalNip}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11pt]">
                    <h3 className="text-center font-bold text-[14pt] uppercase mb-4">
                      DAFTAR URUT NIP DARI DINAS
                    </h3>
                    <table className="w-full border-collapse border border-slate-900 text-[11pt]">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="border border-slate-900 px-2 py-1.5 text-center w-12">
                            NO.
                          </th>
                          <th className="border border-slate-900 px-3 py-1.5 text-center">
                            N A M A
                          </th>
                          <th className="border border-slate-900 px-3 py-1.5 text-center w-48">
                            N I P
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {(skKepsek.daftarUrutRows || []).map((row, idx) => (
                          <tr key={row.id}>
                            <td className="border border-slate-900 px-2 py-1 text-center">
                              {idx + 1}.
                            </td>
                            <td className="border border-slate-900 px-3 py-1 font-medium">
                              {row.nama || '-'}
                            </td>
                            <td className="border border-slate-900 px-3 py-1 text-center font-mono">
                              {row.nip || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-8 flex justify-end pr-6">
                      <div className="w-64 text-[12pt]">
                        <p>{settings.principalTitle},</p>
                        <div className="h-16" />
                        <p className="font-bold">{settings.principalName}</p>
                        {settings.principalRank && <p>{settings.principalRank}</p>}
                        <p>{settings.principalNip}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {menu === 'surat-kuasa-pip' && (
              <PipKuasaPreview data={pipKuasa} settings={settings} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const FormatToolbar: React.FC<{
  bold: boolean;
  center: boolean;
  onToggleBold: () => void;
  onToggleCenter: () => void;
}> = ({ bold, center, onToggleBold, onToggleCenter }) => (
  <div className="flex items-center gap-1">
    <button
      type="button"
      onClick={onToggleBold}
      className={`px-2 py-1 rounded border text-xs font-bold flex items-center gap-1 cursor-pointer ${
        bold
          ? 'bg-slate-900 text-white border-slate-900'
          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
      }`}
      title="Bold"
    >
      <Bold className="w-3 h-3" />
      Bold
    </button>
    <button
      type="button"
      onClick={onToggleCenter}
      className={`px-2 py-1 rounded border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
        center
          ? 'bg-slate-900 text-white border-slate-900'
          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
      }`}
      title="Center"
    >
      <AlignCenter className="w-3 h-3" />
      Center
    </button>
  </div>
);

const QuickEmployeeSelect: React.FC<{
  employees: CategoryGroup['employees'];
  onSelect: (id: string) => void;
  label: string;
}> = ({ employees, onSelect, label }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
    <select
      defaultValue=""
      onChange={(e) => onSelect(e.target.value)}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
    >
      <option value="" disabled>
        -- Pilih Guru / Karyawan --
      </option>
      {employees.map((emp) => (
        <option key={emp.id} value={emp.id}>
          {emp.nama}
        </option>
      ))}
    </select>
  </div>
);

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  supportSelectionBold?: boolean;
}> = ({ label, value, onChange, type = 'text', supportSelectionBold }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const [hint, setHint] = useState<string | null>(null);

  const captureSelection = () => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start !== end) {
      selectionRef.current = { start, end };
      setHint(null);
    }
  };

  const handleBoldClick = () => {
    const el = inputRef.current;
    const liveStart = el?.selectionStart ?? 0;
    const liveEnd = el?.selectionEnd ?? 0;
    const start = liveStart !== liveEnd ? liveStart : selectionRef.current.start;
    const end = liveStart !== liveEnd ? liveEnd : selectionRef.current.end;
    if (start === end) {
      setHint('Blok/pilih sebagian teks nomor surat terlebih dahulu.');
      return;
    }
    setHint(null);
    onChange(toggleBoldSelection(value, start, end));
    selectionRef.current = { start: 0, end: 0 };
    requestAnimationFrame(() => el?.focus());
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-xs font-semibold text-slate-600">{label}</label>
        {supportSelectionBold && (
          <button
            type="button"
            onMouseDown={(e) => {
              captureSelection();
              e.preventDefault();
            }}
            onClick={handleBoldClick}
            className={`px-2 py-0.5 rounded text-[11px] font-bold border transition cursor-pointer ${
              value.includes('**')
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
            title="Blok sebagian teks lalu klik B untuk menebalkan bagian yang dipilih"
          >
            B
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onSelect={captureSelection}
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
        onTouchEnd={captureSelection}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
      {supportSelectionBold && (
        <p className={`text-[10px] mt-0.5 ${hint ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
          {hint || (
            <>
              Blok teks yang ingin ditebalkan lalu klik <strong>B</strong>.
            </>
          )}
        </p>
      )}
    </div>
  );
};

const TextAreaField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
}> = ({ label, value, onChange, rows = 2 }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
    />
  </div>
);

const PreviewRows: React.FC<{
  rows: Array<[string, string]>;
  labelWidthClass?: string;
}> = ({ rows, labelWidthClass = 'w-60 min-w-[235px]' }) => (
  <table className="w-full text-[12pt]">
    <tbody>
      {rows.map(([label, val]) => (
        <tr key={label}>
          <td className={`${labelWidthClass} whitespace-nowrap align-top py-0.5 pl-4 pr-2`}>
            {label}
          </td>
          <td className="whitespace-nowrap align-top py-0.5 pr-1.5">:</td>
          <td className="w-full align-top py-0.5 font-medium">{val || '-'}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const PreviewSignature: React.FC<{ settings: AppSettings; tanggal: string }> = ({
  settings,
  tanggal,
}) => (
  <div className="mt-8 flex justify-end pr-6">
    <div className="w-64 text-[12pt]">
      <p>
        {settings.city}, {formatIndoDatePreview(tanggal)}
      </p>
      <p>{settings.principalTitle}</p>
      <div className="h-16" />
      <p className="font-bold">{settings.principalName}</p>
      {settings.principalRank && <p>{settings.principalRank}</p>}
      <p>{settings.principalNip}</p>
    </div>
  </div>
);
