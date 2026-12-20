import React from 'react';
import { Calendar, UserCheck, CalendarOff, GraduationCap, Users } from 'lucide-react';
import { AppState, MenuKey, YearlyStudent } from '../types';
import { getMonthName } from '../utils/dateUtils';

interface HomeViewProps {
  state: AppState;
  onNavigate?: (menu: MenuKey) => void;
}

function getClassSummary(students: YearlyStudent[], tingkat: string) {
  const list = students.filter((s) => s.tingkat === tingkat);
  return {
    total: list.length,
    l: list.filter((s) => s.lp === 'L').length,
    p: list.filter((s) => s.lp === 'P').length,
  };
}

export const HomeView: React.FC<HomeViewProps> = ({ state }) => {
  const totalEmployees = state.categories.reduce((acc, c) => acc + c.employees.length, 0);
  const latestYear = state.yearlyStudents?.[state.yearlyStudents.length - 1];
  const yearlyList = latestYear?.students || [];
  const totalStudents = yearlyList.length || state.studentDatabase?.students.length || 0;
  const monthLabel = `${getMonthName(state.settings.month)} ${state.settings.year}`;

  const kelas7 = getClassSummary(yearlyList, 'Kelas 7');
  const kelas8 = getClassSummary(yearlyList, 'Kelas 8');
  const kelas9 = getClassSummary(yearlyList, 'Kelas 9');

  const classCards = [
    { label: 'Kelas 7', data: kelas7, badge: 'bg-emerald-100 text-emerald-700' },
    { label: 'Kelas 8', data: kelas8, badge: 'bg-sky-100 text-sky-700' },
    { label: 'Kelas 9', data: kelas9, badge: 'bg-indigo-100 text-indigo-700' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5 min-h-[calc(100vh-4rem)] flex flex-col justify-between">
      <div className="space-y-5">
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-center gap-6">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white p-2 shadow-xl shrink-0 flex items-center justify-center overflow-hidden">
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
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Guru &amp; Karyawan</p>
              <p className="text-xl font-bold text-slate-900">{totalEmployees} Orang</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Siswa</p>
              <p className="text-xl font-bold text-slate-900">{totalStudents} Siswa</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Periode Aktif Daftar Hadir</p>
              <p className="text-xl font-bold text-slate-900">{monthLabel}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <CalendarOff className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Hari Libur Tambahan</p>
              <p className="text-xl font-bold text-slate-900">{state.holidays.length} Tanggal</p>
            </div>
          </div>
        </div>

        {/* Jumlah Siswa Kelas 7, 8, 9 beserta L dan P */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {classCards.map((c) => (
            <div
              key={c.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.badge}`}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Jumlah {c.label} {latestYear ? `(TA ${latestYear.tahunAjaran})` : ''}
                  </p>
                  <p className="text-xl font-bold text-slate-900">{c.data.total} Siswa</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 text-xs font-semibold">
                <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                  L: {c.data.l}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                  P: {c.data.p}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <p
          className="text-[14px] font-bold text-blue-900 select-none"
          style={{ fontFamily: "'Times New Roman', Times, serif" }}
        >
          Created By YAFI REYHAN
        </p>
      </div>
    </div>
  );
};
