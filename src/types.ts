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

export interface AppState {
  schemaVersion?: number;
  settings: AppSettings;
  holidays: Holiday[];
  categories: CategoryGroup[];
  attendance: Record<string, DayAttendance>;
  recap: Record<string, RecapEntry>;
  eventAttendance: EventAttendanceConfig;
}

export type PeriodKey = '1-11' | '12-22' | '23-end';

export type MenuKey =
  | 'home'
  | 'daftar-hadir'
  | 'daftar-hari-guru'
  | 'surat-keterangan-guru'
  | 'surat-tugas-guru'
  | 'surat-tugas-siswa'
  | 'surat-keterangan-siswa'
  | 'surat-kuasa';

export interface LetterBase {
  nomorSurat: string;
  tanggalSurat: string; // YYYY-MM-DD
}

export interface SuratKeteranganGuruData extends LetterBase {
  nama: string;
  nip: string;
  pangkatGolongan: string;
  jabatan: string;
  unitKerja: string;
  keperluan: string;
  keteranganTambahan: string;
}

export interface SuratTugasGuruData extends LetterBase {
  dasarSurat: string;
  nama: string;
  nip: string;
  pangkatGolongan: string;
  jabatan: string;
  tugas: string;
  hariTanggal: string;
  waktu: string;
  tempat: string;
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
