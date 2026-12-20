import React from 'react';
import {
  ClipboardCheck,
  FileBadge,
  Briefcase,
  Users,
  GraduationCap,
  FileSignature,
  Calendar,
  ArrowRight,
  UserCheck,
  CalendarOff,
  CalendarCheck,
  Send,
  Plane,
  FolderOpen,
} from 'lucide-react';
import { AppState, MenuKey } from '../types';
import { getMonthName } from '../utils/dateUtils';

interface HomeViewProps {
  state: AppState;
  onNavigate: (menu: MenuKey) => void;
}

interface MenuCardDef {
  key: MenuKey;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const GURU_CARDS: MenuCardDef[] = [
  {
    key: 'daftar-hadir',
    title: 'Daftar Hadir Guru & Karyawan',
    desc: 'Daftar hadir bulanan (PPPK, PPPK PW, Karyawan, GTT, Guru/Pegawai Tetap), arsiran libur & Excel/PDF.',
    icon: ClipboardCheck,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    key: 'daftar-hari-guru',
    title: 'Daftar Hadir Guru & Pegawai',
    desc: 'Daftar hadir rapat/kegiatan (format Tahun Ajaran dengan/tanpa NIK), tambah/hapus nama & PDF.',
    icon: CalendarCheck,
    color: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    key: 'surat-keterangan-guru',
    title: 'Surat Keterangan Guru & Karyawan',
    desc: 'Format resmi Surat Keterangan Guru/Karyawan SMPN 4 Pare siap cetak PDF.',
    icon: FileBadge,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    key: 'surat-pengantar',
    title: 'Surat Pengantar',
    desc: 'Surat Pengantar berkas dinas lengkap dengan tabel uraian dinamis & cetak PDF.',
    icon: Send,
    color: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    key: 'sppd',
    title: 'SPPD',
    desc: 'Surat Perintah Perjalanan Dinas (Halaman 1 & Halaman 2 pengesahan) siap cetak PDF.',
    icon: Plane,
    color: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    key: 'surat-tugas-guru',
    title: 'Surat Tugas Guru & Karyawan',
    desc: 'Surat Perintah Tugas (1 atau multi pegawai) lengkap dengan format Bold & Center.',
    icon: Briefcase,
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    key: 'surat-kuasa',
    title: 'Surat Kuasa Guru & Karyawan',
    desc: 'Surat kuasa resmi antara pihak pertama dan pihak kedua siap cetak PDF.',
    icon: FileSignature,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    key: 'file-guru',
    title: 'FILE Guru & Karyawan',
    desc: 'Otomatis memuat daftar nama Guru & Karyawan untuk upload dan arsip berkas digital.',
    icon: FolderOpen,
    color: 'bg-lime-50 text-lime-700 border-lime-200',
  },
];

const SISWA_CARDS: MenuCardDef[] = [
  {
    key: 'surat-tugas-siswa',
    title: 'Surat Tugas Siswa',
    desc: 'Surat tugas delegasi siswa (lomba/kegiatan & pembimbing) dengan tabel dinamis & PDF.',
    icon: Users,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    key: 'surat-keterangan-siswa',
    title: 'Surat Keterangan Siswa',
    desc: 'Surat keterangan siswa aktif untuk keperluan administrasi sekolah & cetak PDF.',
    icon: GraduationCap,
    color: 'bg-teal-50 text-teal-700 border-teal-200',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({ state, onNavigate }) => {
  const totalEmployees = state.categories.reduce((acc, c) => acc + c.employees.length, 0);
  const monthLabel = `${getMonthName(state.settings.month)} ${state.settings.year}`;

  const renderCards = (cards: MenuCardDef[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onNavigate(card.key)}
            className="group text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:shadow-md hover:border-emerald-400 transition flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3 ${card.color}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition">
                {card.title}
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
            <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Buka Menu</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-center gap-6">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white p-2 shadow-xl shrink-0 flex items-center justify-center overflow-hidden">
          <img
            src="/logo-smpn4pare.jpg"
            alt="Logo SMP Negeri 4 Pare"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <div className="text-center sm:text-left space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wider uppercase">
            ADMINISTRASI SEKOLAH
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {state.settings.schoolName}
          </h1>
          <p className="text-emerald-100 text-sm sm:text-base max-w-2xl">
            Portal terpadu Data Guru &amp; Pegawai serta Data Siswa — Daftar Hadir, Surat Tugas,
            Surat Keterangan, Surat Pengantar, SPPD, Surat Kuasa, dan Arsip File.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Guru &amp; Karyawan</p>
            <p className="text-xl font-bold text-slate-900">{totalEmployees} Orang</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Periode Aktif Daftar Hadir</p>
            <p className="text-xl font-bold text-slate-900">{monthLabel}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <CalendarOff className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Hari Libur Tambahan</p>
            <p className="text-xl font-bold text-slate-900">{state.holidays.length} Tanggal</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">
          1. Data Guru &amp; Pegawai
        </h2>
        {renderCards(GURU_CARDS)}
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">
          2. Data Siswa
        </h2>
        {renderCards(SISWA_CARDS)}
      </div>
    </div>
  );
};
