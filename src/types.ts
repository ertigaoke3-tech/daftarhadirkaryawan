export interface Employee {
  id: string;
  nama: string;
  nip: string;
  golongan: string;
  jabatanBaris1: string;
  jabatanBaris2?: string;
}

export interface CategoryGroup {
  id: string;
  label: string;
  titlePrefix: string;
  employees: Employee[];
}

export interface Holiday {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
}

export interface AppSettings {
  schoolName: string;
  schoolHeaderLine1: string;
  schoolHeaderLine2: string;
  schoolAddress: string;
  schoolNssNpsn: string;
  schoolContact: string;
  city: string;
  principalTitle: string;
  principalName: string;
  principalRank?: string;
  principalNip: string;
  month: number; // 1 - 12
  year: number;
}

export interface DayAttendance {
  pagiJam?: string;
  pagiTtd?: string;
  siangJam?: string;
  siangTtd?: string;
}

export interface RecapEntry {
  s?: string;
  i?: string;
  a?: string;
  dl?: string;
}

export interface EventEmployee {
  id: string;
  nama: string;
  nik: string;
  nip: string;
  jabatan: string;
}

export interface EventColWidths {
  no?: number;
  nama?: number;
  nik?: number;
  nip?: number;
  jabatan?: number;
  ttd?: number;
}

export interface EventAttendanceConfig {
  kegiatan: string;
  hariTanggal: string;
  jam: string;
  tanggalTtd: string;
  showNik: boolean;
  employees: EventEmployee[];
  colWidths?: EventColWidths;
}

export interface EmployeeFileItem {
  id: string;
  employeeKey: string;
  employeeName: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  dataUrl: string;
}

export interface StudentRecord {
  id: string;
  nama: string;
  nisn: string;
  nomorInduk: string;
  ttl: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin: string;
  agama: string;
  kelas: string;
  namaOrangTua: string;
  namaAyah?: string;
  pekerjaanAyah?: string;
  namaIbu?: string;
  pekerjaanIbu?: string;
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

export interface StudentDatabaseState {
  fileName: string;
  sheetName: string;
  uploadedAt: string;
  headers: string[];
  students: StudentRecord[];
}

export interface YearlyStudent {
  id: string;
  tingkat: string; // 'Kelas 7' | 'Kelas 8' | 'Kelas 9'
  kelas: string;   // '7A', '8B', etc.
  waliKelas: string;
  nis: string;
  nama: string;
  lp: string;      // 'L' | 'P'
}

export interface StudentYearGroup {
  id: string;
  tahunAjaran: string; // e.g. '2026/2027'
  students: YearlyStudent[];
}

export interface ArchiveFileItem {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  dataUrl: string;
}

export interface ArchiveFolder {
  id: string;
  name: string;
  createdAt: string;
  files: ArchiveFileItem[];
}

export interface PiketTuMember {
  id: string;
  nama: string;
}

export interface PiketTuGroup {
  id: string;
  hariTanggal: string;
  members: PiketTuMember[];
}

export interface PiketTuConfig {
  title: string;
  subtitle: string;
  dateRangeLabel: string;
  tanggalTtd: string;
  groups: PiketTuGroup[];
}

export interface LetterSampleRecord {
  id: string;
  menu: MenuKey;
  fileName: string;
  fileType: string;
  uploadedAt: string;
  rawText: string;
  extracted: Record<string, string>;
  dataUrl?: string;
}

export interface AppState {
  schemaVersion?: number;
  updatedAt?: number;
  settings: AppSettings;
  holidays: Holiday[];
  categories: CategoryGroup[];
  attendance: Record<string, DayAttendance>;
  recap: Record<string, RecapEntry>;
  eventAttendance: EventAttendanceConfig;
  employeeFiles?: EmployeeFileItem[];
  studentDatabase?: StudentDatabaseState;
  yearlyStudents?: StudentYearGroup[];
  archiveFolders?: ArchiveFolder[];
  letterSamples?: Partial<Record<MenuKey, LetterSampleRecord>>;
  piketTu?: PiketTuConfig;
}

export type PeriodKey = '1-11' | '12-22' | '23-end';

export type MenuKey =
  | 'home'
  | 'daftar-hadir'
  | 'daftar-hari-guru'
  | 'surat-keterangan-guru'
  | 'surat-pengantar'
  | 'sppd'
  | 'surat-tugas-guru'
  | 'surat-kuasa'
  | 'sk-kepala-sekolah'
  | 'file-guru'
  | 'jadwal-piket-tu'
  | 'data-siswa-lengkap'
  | 'data-siswa-pertahun'
  | 'surat-tugas-siswa'
  | 'surat-keterangan-siswa'
  | 'surat-rekomendasi-siswa'
  | 'surat-keterangan-pip'
  | 'surat-kuasa-pip'
  | 'arsip';

export interface LetterBase {
  nomorSurat: string;
  boldNomorSurat?: boolean;
  tanggalSurat: string; // YYYY-MM-DD
}

export interface SuratKeteranganGuruData extends LetterBase {
  pejabatNama: string;
  pejabatNip: string;
  pejabatPangkat: string;
  pejabatJabatan: string;
  nama: string;
  nip: string;
  pangkatGolongan: string;
  jabatan: string;
  unitKerja: string;
  isiKeterangan: string;
  boldBody?: boolean;
  centerBody?: boolean;
}

export interface AssignedTeacherItem {
  id: string;
  nama: string;
  nip: string;
  pangkatGolongan: string;
  jabatan: string;
}

export interface SuratTugasGuruData extends LetterBase {
  dasarSurat: string;
  teachers: AssignedTeacherItem[];
  unitKerja: string;
  tugas: string;
  hariTanggal: string;
  jam: string;
  tempat: string;
  boldTugas?: boolean;
  centerTugas?: boolean;
}

export interface SuratPengantarRow {
  id: string;
  uraian: string;
  jumlah: string;
  keterangan: string;
}

export interface SuratPengantarData extends LetterBase {
  kepadaYth: string;
  tujuanAlamat: string;
  tujuanKota: string;
  rows: SuratPengantarRow[];
}

export interface SppdData {
  pejabatBerwenang: string;
  namaPegawai: string;
  pangkatGolongan: string;
  jabatan: string;
  tingkatPerjalanan: string;
  maksudPerjalanan: string;
  alatAngkut: string;
  tempatBerangkat: string;
  tempatTujuan: string;
  lamanya: string;
  tanggalBerangkat: string;
  tanggalKembali: string;
  pengikut: string;
  instansi: string;
  mataAnggaran: string;
  keteranganLain: string;
  tanggalDikeluarkan: string;
}

export interface StudentItem {
  id: string;
  nama: string;
  nisn: string;
  kelas: string;
}

export interface SuratTugasSiswaData extends LetterBase {
  dasarSurat: string;
  students: StudentItem[];
  pembimbing: string;
  nipPembimbing: string;
  kegiatan: string;
  hariTanggal: string;
  waktu: string;
  tempat: string;
}

export type StudentLetterTemplate =
  | 'lomba'
  | 'penerimaan'
  | 'tidak-ada-skl'
  | 'kehilangan'
  | 'penulisan-ijazah';

export interface SuratKeteranganSiswaData extends LetterBase {
  template: StudentLetterTemplate;
  pejabatNama: string;
  pejabatNip: string;
  pejabatPangkat: string;
  pejabatJabatan: string;
  pejabatNuptk: string;
  unitKerja: string;
  nama: string;
  nisn: string;
  nomorInduk: string;
  nomorPeserta: string;
  tempatTanggalLahir: string;
  jenisKelamin: string;
  agama: string;
  kelas: string;
  namaOrangTua: string;
  alamat: string;
  sekolahAsal: string;
  diterimaDiKelas: string;
  noKip: string;
  noRekeningBri: string;
  tahunLulus: string;
  ttlIjazah: string;
  ttlBenar: string;
  keperluanLomba: string;
  isiTidakAdaSkhu?: string;
  tandaTanganAn: boolean;
  tandaTanganWakaJabatan: string;
  tandaTanganWakaNama: string;
  tandaTanganWakaNip: string;
}

export interface SuratRekomendasiSiswaData extends LetterBase {
  pejabatNama: string;
  pejabatNip: string;
  pejabatPangkat: string;
  pejabatJabatan: string;
  unitKerja: string;
  alamatSekolah: string;
  akreditasi: string;
  jumlahRombel: string;
  nama: string;
  tempatTanggalLahir: string;
  nisn: string;
  kelas: string;
  namaOrangTua: string;
  alamat: string;
  isiRekomendasi: string;
}

export interface SkPegawaiTaskRow {
  id: string;
  nama: string;
  nip: string;
  pendidikan: string;
  jabatan: string;
  tmt: string;
  tugas: string;
}

export interface SkDaftarUrutRow {
  id: string;
  nama: string;
  nip: string;
}

export interface SkKepalaSekolahData extends LetterBase {
  activeDoc: 'sk-pengangkatan' | 'rincian-tugas-ptt' | 'daftar-urut-nip';
  tentang: string;
  menimbang: string;
  mengingat: string;
  nama: string;
  ttl: string;
  pendidikan: string;
  alamat: string;
  menetapkan: string;
  kesatu: string;
  kedua: string;
  ketiga: string;
  keempat: string;
  ditetapkanDi: string;
  lampiranNomor: string;
  lampiranTanggal: string;
  lampiranTentang: string;
  rincianRows: SkPegawaiTaskRow[];
  daftarUrutRows?: SkDaftarUrutRow[];
}

export interface PipAktivasiRow {
  id: string;
  nama: string;
  kelas: string;
  nisn: string;
  nominal: string;
  noRekening: string;
  virtualAccount: string;
}

export type PipKeteranganTemplate =
  | 'aktivasi'
  | 'pembuatan-atm'
  | 'daftar-sma'
  | 'perwakilan';

export interface PipKeteranganData extends LetterBase {
  template: PipKeteranganTemplate;
  tahunPip: string;
  satuanPendidikan: string;
  aktivasiRows: PipAktivasiRow[];
  nama: string;
  ttl: string;
  nisn: string;
  namaOrangTua: string;
  alamat: string;
  kelas: string;
  noKip: string;
  namaBank: string;
  noRekening: string;
  namaPemilikRekening: string;
  tahunLulusAjaran: string;
  wakilNama: string;
  wakilHubungan: string;
  wakilAlamat: string;
  wakilNoKtp: string;
}

export type PipKuasaTemplate =
  | 'orangtua'
  | 'kolektif'
  | 'perorangan'
  | 'penerimaan-bantuan';

export interface PipKolektifRow {
  id: string;
  nama: string;
  sekolah: string;
  kelas: string;
}

export interface PipKuasaData extends LetterBase {
  template: PipKuasaTemplate;
  pemberiNama: string;
  pemberiTtl: string;
  pemberiAlamat: string;
  pemberiNoKtp: string;
  pemberiNoTelp: string;
  siswaNama: string;
  siswaTtl: string;
  siswaNisn: string;
  siswaKelas: string;
  siswaAlamat: string;
  sekolahNama: string;
  sekolahAlamat: string;
  penerimaNama: string;
  penerimaTtl: string;
  penerimaJabatan: string;
  penerimaAlamat: string;
  penerimaNoKtp: string;
  penerimaNoTelp: string;
  noRekening: string;
  atasNamaRekening: string;
  namaBank: string;
  tahunAjaran: string;
  kolektifRows: PipKolektifRow[];
}

export interface SuratKuasaData extends LetterBase {
  pemberiNama: string;
  pemberiNip: string;
  pemberiJabatan: string;
  pemberiAlamat: string;
  penerimaNama: string;
  penerimaNip: string;
  penerimaJabatan: string;
  penerimaAlamat: string;
  isiKuasa: string;
}
