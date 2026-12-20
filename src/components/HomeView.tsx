import React from 'react';
import { Calendar, UserCheck, CalendarOff, GraduationCap } from 'lucide-react';
import { AppState, MenuKey } from '../types';
import { getMonthName } from '../utils/dateUtils';

interface HomeViewProps {
  state: AppState;
  onNavigate?: (menu: MenuKey) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ state }) => {
  const totalEmployees = state.categories.reduce((acc, c) => acc + c.employees.length, 0);
  const latestYear = state.yearlyStudents?.[state.yearlyStudents.length - 1];
  const totalStudents =
    latestYear?.students.length ?? state.studentDatabase?.students.length ?? 0;
  const monthLabel = `${getMonthName(state.settings.month)} ${state.settings.year}`;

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
            Sistem Administrasi Sekolah Terpadu — SMP Negeri 4 Pare.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Siswa</p>
            <p className="text-xl font-bold text-slate-900">{totalStudents} Siswa</p>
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
    </div>
  );
};
