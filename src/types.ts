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

export interface EventAttendanceConfig {
  kegiatan: string;
  hariTanggal: string;
  jam: string;
  tanggalTtd: string;
  showNik: boolean;
  employees: EventEmployee[];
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

export interface AppState {
  schemaVersion?: number;
  settings: AppSettings;
  holidays: Holiday[];
  categories: CategoryGroup[];
  attendance: Record<string, DayAttendance>;
  recap: Record<string, RecapEntry>;
  eventAttendance: EventAttendanceConfig;
  employeeFiles?: EmployeeFileItem[];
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
  | 'file-guru'
  | 'surat-tugas-siswa'
  | 'surat-keterangan-siswa';

export interface LetterBase {
  nomorSurat: string;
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

export interface SuratKeteranganSiswaData extends LetterBase {
  nama: string;
  nisn: string;
  tempatTanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  kelas: string;
  namaOrangTua: string;
  alamat: string;
  keperluan: string;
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
