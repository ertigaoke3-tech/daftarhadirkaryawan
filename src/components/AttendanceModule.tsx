import React, { useState } from 'react';
import {
  Calendar,
  CalendarOff,
  FileDown,
  FileSpreadsheet,
  Printer,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppState, DayAttendance, Employee, PeriodKey, RecapEntry } from '../types';
import { BULAN_INDONESIA, getDaysInMonth, getMonthName, getPeriodLabel } from '../utils/dateUtils';
import { exportAllCategoriesToExcel, exportCategoryToExcel } from '../utils/excelExport';
import { exportAllCategoriesToPdf, exportCategoryToPdf } from '../utils/pdfExport';
import { AttendanceTable } from './AttendanceTable';

interface AttendanceModuleProps {
  state: AppState;
  editMode: boolean;
  onChangeMonthYear: (month: number, year: number) => void;
  onAddEmployeeClick: (categoryId: string) => void;
  onEditEmployeeClick: (categoryId: string, emp: Employee) => void;
  onDeleteEmployee: (categoryId: string, emp: Employee) => void;
  onUpdateAttendance: (
    categoryId: string,
    empId: string,
    day: number,
    field: keyof DayAttendance,
    value: string,
  ) => void;
  onUpdateRecap: (
    categoryId: string,
    empId: string,
    field: keyof RecapEntry,
    value: string,
  ) => void;
  onOpenSettingsModal: (tab: 'holidays' | 'school') => void;
}

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({
  state,
  editMode,
  onChangeMonthYear,
  onAddEmployeeClick,
  onEditEmployeeClick,
  onDeleteEmployee,
  onUpdateAttendance,
  onUpdateRecap,
  onOpenSettingsModal,
}) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    state.categories[0]?.id || 'guru-tetap',
  );
  const [activePeriod, setActivePeriod] = useState<PeriodKey | 'all'>('1-11');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const activeCategory =
    state.categories.find((c) => c.id === activeCategoryId) || state.categories[0];

  const { month, year } = state.settings;
  const lastDay = getDaysInMonth(year, month);
  const yearOptions = Array.from({ length: 11 }, (_, i) => 2024 + i);
  const periodsToRender: PeriodKey[] =
    activePeriod === 'all' ? ['1-11', '12-22', '23-end'] : [activePeriod];

  const handleExportExcel = async (all: boolean) => {
    setBusyAction(all ? 'excel-all' : 'excel');
    try {
      if (all) {
        await exportAllCategoriesToExcel(state);
      } else if (activeCategory) {
        await exportCategoryToExcel(activeCategory, state);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportPdf = (all: boolean) => {
    if (all) {
      exportAllCategoriesToPdf(state);
    } else if (activeCategory) {
      exportCategoryToPdf(activeCategory, state);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5 space-y-4">
      {/* Control Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Daftar Hadir Guru &amp; Karyawan</h2>
            <p className="text-xs text-slate-500">
              Tambah/kurangi nama otomatis menyesuaikan baris tabel • Sabtu, Minggu &amp; tanggal
              libur otomatis diarsir abu-abu
            </p>
          </div>

          {/* Month & Year Picker */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <select
                value={month}
                onChange={(e) => onChangeMonthYear(Number(e.target.value), year)}
                className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                aria-label="Pilih Bulan"
              >
                {BULAN_INDONESIA.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => onChangeMonthYear(month, Number(e.target.value))}
                className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                aria-label="Pilih Tahun"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onOpenSettingsModal('holidays')}
              className="px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <CalendarOff className="w-4 h-4 text-slate-600" />
              Hari Libur ({state.holidays.length})
            </button>

            <button
              type="button"
              onClick={() => onOpenSettingsModal('school')}
              className="px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-slate-600" />
              Kop &amp; Sekolah
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          {state.categories.map((cat) => {
            const isActive = cat.id === activeCategory?.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat.employees.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Period & Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['1-11', '12-22', '23-end'] as PeriodKey[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setActivePeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activePeriod === p
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {getPeriodLabel(year, month, p)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActivePeriod('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activePeriod === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua (1 – {lastDay} {getMonthName(month)})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editMode && activeCategory && (
              <button
                type="button"
                onClick={() => onAddEmployeeClick(activeCategory.id)}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Nama
              </button>
            )}

            <button
              type="button"
              onClick={() => handleExportPdf(false)}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Cetak PDF
            </button>

            <button
              type="button"
              onClick={() => handleExportPdf(true)}
              className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              title="Download PDF seluruh kategori"
            >
              <FileDown className="w-4 h-4" />
              PDF Semua
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleExportExcel(false)}
              className="px-3 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleExportExcel(true)}
              className="px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 disabled:opacity-60 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              title="Download Excel seluruh kategori"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Semua
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Tables */}
      {activeCategory && (
        <div className="space-y-6">
          {periodsToRender.map((p) => (
            <div key={p} className="print-page-break">
              <AttendanceTable
                category={activeCategory}
                settings={state.settings}
                holidays={state.holidays}
                period={p}
                editMode={editMode}
                attendance={state.attendance}
                recap={state.recap}
                onEditEmployee={(emp) => onEditEmployeeClick(activeCategory.id, emp)}
                onDeleteEmployee={(emp) => onDeleteEmployee(activeCategory.id, emp)}
                onUpdateAttendance={(empId, day, field, value) =>
                  onUpdateAttendance(activeCategory.id, empId, day, field, value)
                }
                onUpdateRecap={(empId, field, value) =>
                  onUpdateRecap(activeCategory.id, empId, field, value)
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
