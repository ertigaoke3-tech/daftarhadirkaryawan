import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  Bold,
  FileDown,
  Plus,
  Printer,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  AppSettings,
  CategoryGroup,
  MenuKey,
  SppdData,
  SuratKeteranganGuruData,
  SuratKeteranganSiswaData,
  SuratKuasaData,
  SuratPengantarData,
  SuratTugasGuruData,
  SuratTugasSiswaData,
} from '../types';
import { BULAN_INDONESIA } from '../utils/dateUtils';
import {
  exportSppdPdf,
  exportSuratKeteranganGuruPdf,
  exportSuratKeteranganSiswaPdf,
  exportSuratKuasaPdf,
  exportSuratPengantarPdf,
  exportSuratTugasGuruPdf,
  exportSuratTugasSiswaPdf,
} from '../utils/pdfExport';

export type LetterMenuKey = Exclude<
  MenuKey,
  'home' | 'daftar-hadir' | 'daftar-hari-guru' | 'file-guru'
>;

interface LettersModuleProps {
  menu: LetterMenuKey;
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

const MENU_TITLES: Record<LetterMenuKey, string> = {
  'surat-keterangan-guru': 'Surat Keterangan Guru & Karyawan',
  'surat-tugas-guru': 'Surat Tugas Guru & Karyawan',
  'surat-pengantar': 'Surat Pengantar',
  sppd: 'SPPD (Surat Perintah Perjalanan Dinas)',
  'surat-kuasa': 'Surat Kuasa Guru & Karyawan',
  'surat-tugas-siswa': 'Surat Tugas Siswa',
  'surat-keterangan-siswa': 'Surat Keterangan Siswa',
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
    nomorSurat: '900 /     / 418.20.2.76.04 / 2026',
    tanggalSurat: todayIso(),
    kepadaYth: 'Kepala Dinas Pendidikan Kab. Kediri\nBidang Keuangan',
    tujuanAlamat: 'Jln. Airlangga Paron',
    tujuanKota: 'Kediri',
    rows: [
      {
        id: 'p-1',
        uraian: 'Mengirimkan Berkas SPJ GAJI Desember 2026 SMP Negeri 4 Pare.',
        jumlah: '2 (dua) Rangkap Berkas',
        keterangan: 'Berkas Terlampir',
      },
      {
        id: 'p-2',
        uraian: 'Mengirimkan Berkas BKU TW4 Tahun 2026 SMP Negeri 4 Pare.',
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
    nomorSurat: '421.3 /     / 418.20.2.76.04 / 2026',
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

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      if (menu === 'surat-keterangan-guru') await exportSuratKeteranganGuruPdf(skGuru, settings);
      if (menu === 'surat-tugas-guru') await exportSuratTugasGuruPdf(stGuru, settings);
      if (menu === 'surat-pengantar') await exportSuratPengantarPdf(pengantar, settings);
      if (menu === 'sppd') await exportSppdPdf(sppd, settings);
      if (menu === 'surat-tugas-siswa') await exportSuratTugasSiswaPdf(stSiswa, settings);
      if (menu === 'surat-keterangan-siswa') await exportSuratKeteranganSiswaPdf(skSiswa, settings);
      if (menu === 'surat-kuasa') await exportSuratKuasaPdf(kuasa, settings);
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
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{MENU_TITLES[menu]}</h2>
          <p className="text-xs text-slate-500">
            Format resmi {settings.schoolName} • Klik Cetak PDF untuk mengunduh dokumen siap cetak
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
        {editMode && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 no-print">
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
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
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
          </div>
        )}

        {/* Live A4 Preview */}
        <div
          className={`${
            editMode ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
          } bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs text-slate-900 print:border-0 print:shadow-none`}
        >
          <div style={{ fontFamily: "'Times New Roman', Times, serif" }} className="text-[14px] leading-relaxed">
            <div className="flex items-center gap-4 pb-3 border-b-4 border-double border-slate-900 mb-5">
              <img
                src={
                  menu === 'surat-tugas-guru' ||
                  menu === 'surat-tugas-siswa' ||
                  menu === 'surat-keterangan-guru' ||
                  menu === 'surat-keterangan-siswa'
                    ? '/logo-kediri.png'
                    : '/logo-smpn4pare.jpg'
                }
                alt="Logo"
                className="w-20 h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center leading-snug">
                <p className="font-bold text-sm uppercase">{settings.schoolHeaderLine1}</p>
                <p className="font-bold text-base uppercase">{settings.schoolHeaderLine2}</p>
                <p className="font-bold text-lg uppercase">{settings.schoolName}</p>
                <p className="text-xs">{settings.schoolAddress}</p>
                <p className="text-xs">{settings.schoolNssNpsn}</p>
                <p className="text-xs">{settings.schoolContact}</p>
              </div>
            </div>

            {menu === 'surat-keterangan-guru' && (
              <>
                <div className="text-center mb-5">
                  <h3 className="font-bold text-base underline uppercase">SURAT KETERANGAN</h3>
                  <p className="text-sm">Nomor : {skGuru.nomorSurat}</p>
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
                  <h3 className="font-bold text-base underline uppercase">SURAT PERINTAH TUGAS</h3>
                  <p className="text-sm">No : {stGuru.nomorSurat}</p>
                </div>
                {stGuru.dasarSurat && (
                  <div className="mb-3">
                    <p className="font-bold">Dasar :</p>
                    <p className="pl-6">{stGuru.dasarSurat}</p>
                  </div>
                )}
                <p className="mb-2">
                  Yang bertanda tangan di bawah ini Kepala {settings.schoolName} Kabupaten Kediri,
                  dengan ini memberi tugas kepada :
                </p>
                {stGuru.teachers.map((t) => (
                  <div key={t.id} className="mb-2">
                    <PreviewRows
                      rows={[
                        ['N a m a', t.nama],
                        ['N I P', t.nip],
                        ['Pangkat/Gol.Ruang', t.pangkatGolongan],
                        ['Jabatan', t.jabatan],
                      ]}
                    />
                  </div>
                ))}
                <PreviewRows rows={[['Unit kerja', stGuru.unitKerja]]} />
                <p className="mt-3 font-bold">U n t u k :</p>
                <p
                  className={`pl-4 mt-1 ${stGuru.boldTugas ? 'font-bold' : ''} ${
                    stGuru.centerTugas ? 'text-center pl-0' : ''
                  }`}
                >
                  1. {stGuru.tugas}
                </p>
                <div className="pl-4 my-2">
                  <PreviewRows
                    rows={[
                      ['Hari / Tanggal', stGuru.hariTanggal],
                      ['Jam', stGuru.jam],
                      ['Tempat', stGuru.tempat],
                    ]}
                  />
                </div>
                <p className="pl-4">2. Melaksanakan tugas ini dengan penuh tanggung jawab</p>
                <p className="pl-4">3. Melaporkan Hasil Kegiatan</p>
                <p className="mt-4">
                  Demikian Surat Tugas ini dibuat untuk dilaksanakan dan dipergunakan sebagaimana
                  mestinya. Apabila dikemudian hari terdapat kekeliruan dalam Surat ini, akan
                  diadakan perbaikan.
                </p>
                <PreviewSignature settings={settings} tanggal={stGuru.tanggalSurat} />
              </>
            )}

            {menu === 'surat-pengantar' && (
              <>
                <div className="flex justify-end mb-3">
                  <div className="w-64 text-sm">
                    <p>
                      {settings.city}, {formatIndoDatePreview(pengantar.tanggalSurat)}
                    </p>
                    <p className="mt-2">Kepada :</p>
                    <p className="whitespace-pre-line">Yth. {pengantar.kepadaYth}</p>
                    {pengantar.tujuanAlamat && <p>{pengantar.tujuanAlamat}</p>}
                    <p>Di -</p>
                    <p className="pl-6 font-semibold">{pengantar.tujuanKota}</p>
                  </div>
                </div>
                <div className="text-center mb-4">
                  <h3 className="font-bold text-base underline uppercase">
                    S U R A T - P E N G A N T A R
                  </h3>
                  <p className="text-sm">Nomor : {pengantar.nomorSurat}</p>
                </div>
                <table className="w-full border-collapse border border-slate-900 text-xs mb-4">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-900 px-2 py-1.5 text-center w-10">No.</th>
                      <th className="border border-slate-900 px-2 py-1.5 text-center">URAIAN</th>
                      <th className="border border-slate-900 px-2 py-1.5 text-center w-28">
                        JUMLAH
                      </th>
                      <th className="border border-slate-900 px-2 py-1.5 text-center w-32">
                        KETERANGAN
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pengantar.rows.map((r, idx) => (
                      <tr key={r.id}>
                        <td className="border border-slate-900 px-2 py-1.5 text-center">
                          {idx + 1}.
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5">{r.uraian || '-'}</td>
                        <td className="border border-slate-900 px-2 py-1.5 text-center">
                          {r.jumlah || '-'}
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5">
                          {r.keterangan || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mb-6">Dikirim dengan hormat, Terimakasih.</p>
                <div className="grid grid-cols-2 gap-8 text-sm">
                  <div>
                    <p>Diterima Tgl ____________________</p>
                    <p>Yang Menerima,</p>
                    <div className="h-16" />
                    <p>_______________________</p>
                  </div>
                  <div>
                    <p>Mengetahui,</p>
                    <p>{settings.principalTitle}</p>
                    <div className="h-16" />
                    <p className="font-bold">{settings.principalName}</p>
                    <p>{settings.principalNip}</p>
                  </div>
                </div>
              </>
            )}

            {menu === 'sppd' && (
              <>
                <h3 className="text-center font-bold text-base uppercase mb-4">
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
      <p>
        {settings.city}, {formatIndoDatePreview(tanggal)}
      </p>
      <p>{settings.principalTitle}</p>
      <div className="h-16" />
      <p className="font-bold">{settings.principalName}</p>
      <p>Pembina, IV/a</p>
      <p>{settings.principalNip}</p>
    </div>
  </div>
);
