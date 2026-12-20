import React, { useMemo, useState } from 'react';
import { FileDown, Plus, Printer, Trash2, UserCheck } from 'lucide-react';
import {
  AppSettings,
  CategoryGroup,
  MenuKey,
  SuratKeteranganGuruData,
  SuratKeteranganSiswaData,
  SuratKuasaData,
  SuratTugasGuruData,
  SuratTugasSiswaData,
} from '../types';
import { BULAN_INDONESIA } from '../utils/dateUtils';
import {
  exportSuratKeteranganGuruPdf,
  exportSuratKeteranganSiswaPdf,
  exportSuratKuasaPdf,
  exportSuratTugasGuruPdf,
  exportSuratTugasSiswaPdf,
} from '../utils/pdfExport';

interface LettersModuleProps {
  menu: Exclude<MenuKey, 'home' | 'daftar-hadir' | 'daftar-hari-guru'>;
  settings: AppSettings;
  categories: CategoryGroup[];
  editMode: boolean;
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

const MENU_TITLES: Record<Exclude<MenuKey, 'home' | 'daftar-hadir' | 'daftar-hari-guru'>, string> = {
  'surat-keterangan-guru': 'Surat Keterangan Guru',
  'surat-tugas-guru': 'Surat Tugas Guru',
  'surat-tugas-siswa': 'Surat Tugas Siswa',
  'surat-keterangan-siswa': 'Surat Keterangan Siswa',
  'surat-kuasa': 'Surat Kuasa',
};

export const LettersModule: React.FC<LettersModuleProps> = ({
  menu,
  settings,
  categories,
  editMode,
}) => {
  const allEmployees = useMemo(
    () => categories.flatMap((c) => c.employees),
    [categories],
  );

  const [exporting, setExporting] = useState(false);

  const [skGuru, setSkGuru] = useState<SuratKeteranganGuruData>({
    nomorSurat: '421.3 /     / 418.20.1.32 / 2026',
    tanggalSurat: todayIso(),
    nama: allEmployees[1]?.nama || 'LILIK, S.Pd.',
    nip: allEmployees[1]?.nip || 'NIP. 19680704 199203 2 009',
    pangkatGolongan: allEmployees[1]?.golongan || 'IV/c',
    jabatan: allEmployees[1]?.jabatanBaris1 || 'Guru BIG / B. Jawa',
    unitKerja: settings.schoolName,
    keperluan: 'Pengajuan Tunjangan Profesi / Administrasi Kepegawaian',
    keteranganTambahan: '',
  });

  const [stGuru, setStGuru] = useState<SuratTugasGuruData>({
    nomorSurat: '800 /     / 418.20.1.32 / 2026',
    tanggalSurat: todayIso(),
    dasarSurat: 'Undangan Dinas Pendidikan Kabupaten Kediri',
    nama: allEmployees[1]?.nama || 'LILIK, S.Pd.',
    nip: allEmployees[1]?.nip || 'NIP. 19680704 199203 2 009',
    pangkatGolongan: allEmployees[1]?.golongan || 'IV/c',
    jabatan: allEmployees[1]?.jabatanBaris1 || 'Guru BIG / B. Jawa',
    tugas: 'Mengikuti Rapat Koordinasi / Workshop Kurikulum',
    hariTanggal: 'Senin, 21 Desember 2026',
    waktu: '08.00 WIB s.d. Selesai',
    tempat: 'Aula Dinas Pendidikan Kab. Kediri',
  });

  const [stSiswa, setStSiswa] = useState<SuratTugasSiswaData>({
    nomorSurat: '421.3 /     / 418.20.1.32 / 2026',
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
    nomorSurat: '421.3 /     / 418.20.1.32 / 2026',
    tanggalSurat: todayIso(),
    nama: 'Muhammad Rizky Pratama',
    nisn: '0123456789',
    tempatTanggalLahir: 'Kediri, 15 Mei 2012',
    jenisKelamin: 'Laki-laki',
    kelas: 'VIII-A',
    namaOrangTua: 'Budi Santoso',
    alamat: 'Jl. Brawijaya No. 12, Pare, Kab. Kediri',
    keperluan: 'Persyaratan Administrasi Beasiswa / Pendaftaran Lomba',
  });

  const [kuasa, setKuasa] = useState<SuratKuasaData>({
    nomorSurat: '800 /     / 418.20.1.32 / 2026',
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

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      if (menu === 'surat-keterangan-guru') await exportSuratKeteranganGuruPdf(skGuru, settings);
      if (menu === 'surat-tugas-guru') await exportSuratTugasGuruPdf(stGuru, settings);
      if (menu === 'surat-tugas-siswa') await exportSuratTugasSiswaPdf(stSiswa, settings);
      if (menu === 'surat-keterangan-siswa') await exportSuratKeteranganSiswaPdf(skSiswa, settings);
      if (menu === 'surat-kuasa') await exportSuratKuasaPdf(kuasa, settings);
    } finally {
      setExporting(false);
    }
  };

  const applyEmployeeToSkGuru = (empId: string) => {
    const emp = allEmployees.find((e) => e.id === empId);
    if (!emp) return;
    setSkGuru((prev) => ({
      ...prev,
      nama: emp.nama,
      nip: emp.nip || '-',
      pangkatGolongan: emp.golongan || '-',
      jabatan: emp.jabatanBaris2 ? `${emp.jabatanBaris1} ${emp.jabatanBaris2}` : emp.jabatanBaris1,
    }));
  };

  const applyEmployeeToStGuru = (empId: string) => {
    const emp = allEmployees.find((e) => e.id === empId);
    if (!emp) return;
    setStGuru((prev) => ({
      ...prev,
      nama: emp.nama,
      nip: emp.nip || '-',
      pangkatGolongan: emp.golongan || '-',
      jabatan: emp.jabatanBaris2 ? `${emp.jabatanBaris1} ${emp.jabatanBaris2}` : emp.jabatanBaris1,
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{MENU_TITLES[menu]}</h2>
          <p className="text-xs text-slate-500">
            Lengkapi formulir di sebelah kiri, cek pratinjau surat resmi di kanan, lalu klik Cetak PDF.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Form Panel (visible in Edit mode) */}
        {editMode && (
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 no-print">
          {menu === 'surat-keterangan-guru' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ambil Cepat dari Daftar Guru/Karyawan
                </label>
                <div className="relative">
                  <select
                    defaultValue=""
                    onChange={(e) => applyEmployeeToSkGuru(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="" disabled>
                      -- Pilih Guru / Karyawan --
                    </option>
                    {allEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Nomor Surat"
                  value={skGuru.nomorSurat}
                  onChange={(v) => setSkGuru({ ...skGuru, nomorSurat: v })}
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
                  label="Golongan"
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
              <TextAreaField
                label="Keperluan Surat"
                value={skGuru.keperluan}
                onChange={(v) => setSkGuru({ ...skGuru, keperluan: v })}
              />
              <TextAreaField
                label="Keterangan Tambahan (opsional)"
                value={skGuru.keteranganTambahan}
                onChange={(v) => setSkGuru({ ...skGuru, keteranganTambahan: v })}
              />
            </>
          )}

          {menu === 'surat-tugas-guru' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ambil Cepat dari Daftar Guru/Karyawan
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => applyEmployeeToStGuru(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="" disabled>
                    -- Pilih Guru / Karyawan --
                  </option>
                  {allEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Nomor Surat"
                  value={stGuru.nomorSurat}
                  onChange={(v) => setStGuru({ ...stGuru, nomorSurat: v })}
                />
                <InputField
                  label="Tanggal Surat"
                  type="date"
                  value={stGuru.tanggalSurat}
                  onChange={(v) => setStGuru({ ...stGuru, tanggalSurat: v })}
                />
              </div>
              <InputField
                label="Dasar Surat (opsional)"
                value={stGuru.dasarSurat}
                onChange={(v) => setStGuru({ ...stGuru, dasarSurat: v })}
              />
              <InputField
                label="Nama yang Ditugaskan"
                value={stGuru.nama}
                onChange={(v) => setStGuru({ ...stGuru, nama: v })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <InputField
                    label="NIP"
                    value={stGuru.nip}
                    onChange={(v) => setStGuru({ ...stGuru, nip: v })}
                  />
                </div>
                <InputField
                  label="Golongan"
                  value={stGuru.pangkatGolongan}
                  onChange={(v) => setStGuru({ ...stGuru, pangkatGolongan: v })}
                />
              </div>
              <InputField
                label="Jabatan"
                value={stGuru.jabatan}
                onChange={(v) => setStGuru({ ...stGuru, jabatan: v })}
              />
              <TextAreaField
                label="Tugas / Kegiatan"
                value={stGuru.tugas}
                onChange={(v) => setStGuru({ ...stGuru, tugas: v })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Hari / Tanggal Pelaksanaan"
                  value={stGuru.hariTanggal}
                  onChange={(v) => setStGuru({ ...stGuru, hariTanggal: v })}
                />
                <InputField
                  label="Waktu"
                  value={stGuru.waktu}
                  onChange={(v) => setStGuru({ ...stGuru, waktu: v })}
                />
              </div>
              <InputField
                label="Tempat"
                value={stGuru.tempat}
                onChange={(v) => setStGuru({ ...stGuru, tempat: v })}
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
                        title="Hapus baris"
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
                  label="NIP Pembimbing (opsional)"
                  value={stSiswa.nipPembimbing}
                  onChange={(v) => setStSiswa({ ...stSiswa, nipPembimbing: v })}
                />
              </div>
            </>
          )}

          {menu === 'surat-keterangan-siswa' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Nomor Surat"
                  value={skSiswa.nomorSurat}
                  onChange={(v) => setSkSiswa({ ...skSiswa, nomorSurat: v })}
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
                onChange={(v) => setSkSiswa({ ...skSiswa, nama: v })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="NISN"
                  value={skSiswa.nisn}
                  onChange={(v) => setSkSiswa({ ...skSiswa, nisn: v })}
                />
                <InputField
                  label="Kelas"
                  value={skSiswa.kelas}
                  onChange={(v) => setSkSiswa({ ...skSiswa, kelas: v })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Tempat / Tgl. Lahir"
                  value={skSiswa.tempatTanggalLahir}
                  onChange={(v) => setSkSiswa({ ...skSiswa, tempatTanggalLahir: v })}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={skSiswa.jenisKelamin}
                    onChange={(e) =>
                      setSkSiswa({
                        ...skSiswa,
                        jenisKelamin: e.target.value as 'Laki-laki' | 'Perempuan',
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>
              <InputField
                label="Nama Orang Tua / Wali"
                value={skSiswa.namaOrangTua}
                onChange={(v) => setSkSiswa({ ...skSiswa, namaOrangTua: v })}
              />
              <InputField
                label="Alamat"
                value={skSiswa.alamat}
                onChange={(v) => setSkSiswa({ ...skSiswa, alamat: v })}
              />
              <TextAreaField
                label="Keperluan"
                value={skSiswa.keperluan}
                onChange={(v) => setSkSiswa({ ...skSiswa, keperluan: v })}
              />
            </>
          )}

          {menu === 'surat-kuasa' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Nomor Surat"
                  value={kuasa.nomorSurat}
                  onChange={(v) => setKuasa({ ...kuasa, nomorSurat: v })}
                />
                <InputField
                  label="Tanggal Surat"
                  type="date"
                  value={kuasa.tanggalSurat}
                  onChange={(v) => setKuasa({ ...kuasa, tanggalSurat: v })}
                />
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Pihak Pertama (Pemberi Kuasa)
                </p>
                <InputField
                  label="Nama Pemberi Kuasa"
                  value={kuasa.pemberiNama}
                  onChange={(v) => setKuasa({ ...kuasa, pemberiNama: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <p className="text-xs font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Pihak Kedua (Penerima Kuasa)
                </p>
                <InputField
                  label="Nama Penerima Kuasa"
                  value={kuasa.penerimaNama}
                  onChange={(v) => setKuasa({ ...kuasa, penerimaNama: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        </div>
        )}

        {/* Live A4 Preview */}
        <div
          className={`${
            editMode ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
          } bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs text-slate-900 print:border-0 print:shadow-none`}
        >
          <div style={{ fontFamily: "'Times New Roman', Times, serif" }} className="text-[14px] leading-relaxed">
            {/* Kop Surat */}
            <div className="flex items-center gap-4 pb-3 border-b-4 border-double border-slate-900 mb-5">
              <img
                src="/logo-smpn4pare.jpg"
                alt="Logo"
                className="w-20 h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center">
                <p className="font-bold text-sm uppercase">{settings.schoolHeaderLine1}</p>
                <p className="font-bold text-base uppercase">{settings.schoolHeaderLine2}</p>
                <p className="font-bold text-lg uppercase">{settings.schoolName}</p>
                <p className="text-xs">{settings.schoolAddress}</p>
                <p className="text-xs">{settings.schoolContact}</p>
              </div>
            </div>

            {menu === 'surat-keterangan-guru' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">SURAT KETERANGAN</h3>
                  <p className="text-sm">Nomor : {skGuru.nomorSurat}</p>
                </div>
                <p className="mb-3">
                  Yang bertanda tangan di bawah ini Kepala {settings.schoolName}, Kabupaten Kediri,
                  menerangkan dengan sesungguhnya bahwa:
                </p>
                <PreviewRows
                  rows={[
                    ['Nama', skGuru.nama],
                    ['NIP', skGuru.nip],
                    ['Pangkat / Golongan', skGuru.pangkatGolongan],
                    ['Jabatan', skGuru.jabatan],
                    ['Unit Kerja', skGuru.unitKerja],
                  ]}
                />
                <p className="mt-3">
                  Adalah benar-benar Guru / Pegawai yang aktif bertugas di {settings.schoolName}.
                  Surat keterangan ini diberikan untuk keperluan: {skGuru.keperluan}.
                </p>
                {skGuru.keteranganTambahan && <p className="mt-2">{skGuru.keteranganTambahan}</p>}
                <p className="mt-3">
                  Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan
                  sebagaimana mestinya.
                </p>
                <PreviewSignature settings={settings} tanggal={skGuru.tanggalSurat} />
              </>
            )}

            {menu === 'surat-tugas-guru' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">SURAT TUGAS</h3>
                  <p className="text-sm">Nomor : {stGuru.nomorSurat}</p>
                </div>
                {stGuru.dasarSurat && (
                  <p className="mb-3">
                    <strong>Dasar :</strong> {stGuru.dasarSurat}
                  </p>
                )}
                <p className="text-center font-bold my-3">MENUGASKAN :</p>
                <p className="mb-2">Kepada :</p>
                <PreviewRows
                  rows={[
                    ['Nama', stGuru.nama],
                    ['NIP', stGuru.nip],
                    ['Pangkat / Golongan', stGuru.pangkatGolongan],
                    ['Jabatan', stGuru.jabatan],
                  ]}
                />
                <p className="mt-3 mb-2">Untuk melaksanakan tugas sebagai berikut :</p>
                <PreviewRows
                  rows={[
                    ['Tugas / Kegiatan', stGuru.tugas],
                    ['Hari / Tanggal', stGuru.hariTanggal],
                    ['Waktu', stGuru.waktu],
                    ['Tempat', stGuru.tempat],
                  ]}
                />
                <p className="mt-3">
                  Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab
                  dan melaporkan hasilnya setelah selesai melaksanakan tugas.
                </p>
                <PreviewSignature settings={settings} tanggal={stGuru.tanggalSurat} />
              </>
            )}

            {menu === 'surat-tugas-siswa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">SURAT TUGAS SISWA</h3>
                  <p className="text-sm">Nomor : {stSiswa.nomorSurat}</p>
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

            {menu === 'surat-keterangan-siswa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">
                    SURAT KETERANGAN SISWA
                  </h3>
                  <p className="text-sm">Nomor : {skSiswa.nomorSurat}</p>
                </div>
                <p className="mb-3">
                  Yang bertanda tangan di bawah ini Kepala {settings.schoolName}, Kabupaten Kediri,
                  menerangkan dengan sesungguhnya bahwa:
                </p>
                <PreviewRows
                  rows={[
                    ['Nama Lengkap', skSiswa.nama],
                    ['NISN', skSiswa.nisn],
                    ['Tempat / Tgl. Lahir', skSiswa.tempatTanggalLahir],
                    ['Jenis Kelamin', skSiswa.jenisKelamin],
                    ['Kelas', skSiswa.kelas],
                    ['Nama Orang Tua / Wali', skSiswa.namaOrangTua],
                    ['Alamat', skSiswa.alamat],
                  ]}
                />
                <p className="mt-3">
                  Adalah benar-benar siswa aktif yang terdaftar di {settings.schoolName} pada tahun
                  pelajaran berjalan. Surat keterangan ini dibuat untuk keperluan:{' '}
                  {skSiswa.keperluan}.
                </p>
                <p className="mt-3">
                  Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan
                  sebagaimana mestinya.
                </p>
                <PreviewSignature settings={settings} tanggal={skSiswa.tanggalSurat} />
              </>
            )}

            {menu === 'surat-kuasa' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">SURAT KUASA</h3>
                  <p className="text-sm">Nomor : {kuasa.nomorSurat}</p>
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
                <div className="mt-8 grid grid-cols-2 gap-8 text-sm">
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
          </div>
        </div>
      </div>
    </div>
  );
};

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
}> = ({ label, value, onChange, type = 'text' }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
    />
  </div>
);

const TextAreaField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
    <textarea
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
    />
  </div>
);

const PreviewRows: React.FC<{ rows: Array<[string, string]> }> = ({ rows }) => (
  <table className="w-full text-[13.5px]">
    <tbody>
      {rows.map(([label, val]) => (
        <tr key={label}>
          <td className="w-40 align-top py-0.5 pl-4">{label}</td>
          <td className="w-4 align-top py-0.5">:</td>
          <td className="align-top py-0.5 font-medium">{val || '-'}</td>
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
    <div className="w-64 text-sm">
      <p>Dikeluarkan di : {settings.city}</p>
      <p>Pada tanggal : {formatIndoDatePreview(tanggal)}</p>
      <p className="mt-1">{settings.principalTitle}</p>
      <div className="h-16" />
      <p className="font-bold">{settings.principalName}</p>
      <p>{settings.principalNip}</p>
    </div>
  </div>
);
