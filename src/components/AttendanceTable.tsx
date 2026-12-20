import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  AppSettings,
  CategoryGroup,
  DayAttendance,
  Employee,
  Holiday,
  PeriodKey,
  RecapEntry,
} from '../types';
import {
  getHolidayReason,
  getMonthName,
  getPeriodDays,
  getPeriodEndDate,
} from '../utils/dateUtils';

interface AttendanceTableProps {
  category: CategoryGroup;
  settings: AppSettings;
  holidays: Holiday[];
  period: PeriodKey;
  editMode: boolean;
  attendance: Record<string, DayAttendance>;
  recap: Record<string, RecapEntry>;
  onEditEmployee: (emp: Employee) => void;
  onDeleteEmployee: (emp: Employee) => void;
  onUpdateAttendance: (
    empId: string,
    day: number,
    field: keyof DayAttendance,
    value: string,
  ) => void;
  onUpdateRecap: (empId: string, field: keyof RecapEntry, value: string) => void;
}

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  category,
  settings,
  holidays,
  period,
  editMode,
  attendance,
  recap,
  onEditEmployee,
  onDeleteEmployee,
  onUpdateAttendance,
  onUpdateRecap,
}) => {
  const { month, year } = settings;
  const monthName = getMonthName(month);
  const days = getPeriodDays(year, month, period);
  const isLastPeriod = period === '23-end';
  const endDay = getPeriodEndDate(year, month, period);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 sm:p-6 overflow-x-auto print:border-0 print:shadow-none print:p-0">
      <div className="min-w-[980px]">
        <div className="text-center mb-3" style={{ fontFamily: "'Times New Roman', Times, serif" }}>
          <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase text-slate-950">
            {category.titlePrefix} {settings.schoolName}
          </h2>
          <p className="text-sm font-bold uppercase text-slate-900">
            BULAN {monthName} {year}
          </p>
        </div>

        <table className="attendance-table text-[11px] text-slate-900">
          <thead>
            <tr className="bg-slate-50">
              <th rowSpan={3} className="w-8 px-1 py-1 text-center font-bold">
                NO.
              </th>
              <th rowSpan={3} className="w-52 px-2 py-1 text-center font-bold">
                <div>NAMA</div>
                <div className="text-[10px] font-semibold">NIP.</div>
              </th>
              <th rowSpan={3} className="w-11 px-1 py-1 text-center font-bold">
                GOL
              </th>
              <th rowSpan={3} className="w-36 px-2 py-1 text-center font-bold">
                JABATAN
              </th>
              <th rowSpan={3} className="w-12 px-1 py-1 text-center font-bold">
                WAKTU
              </th>
              <th colSpan={days.length * 2} className="px-1 py-1 text-center font-bold">
                TANGGAL
              </th>
              {isLastPeriod && (
                <th colSpan={4} className="px-1 py-1 text-center font-bold">
                  REKAPITULASI
                </th>
              )}
              {editMode && (
                <th rowSpan={3} className="w-14 px-1 py-1 text-center font-bold no-print">
                  AKSI
                </th>
              )}
            </tr>

            <tr className="bg-slate-50">
              {days.map((day) => {
                const reason = getHolidayReason(year, month, day, holidays);
                return (
                  <th
                    key={day}
                    colSpan={2}
                    title={reason ? `Libur: ${reason}` : `Tanggal ${day}`}
                    className={`px-1 py-0.5 text-center font-bold ${
                      reason ? 'holiday-cell' : ''
                    }`}
                  >
                    {day}
                  </th>
                );
              })}
              {isLastPeriod && (
                <>
                  <th rowSpan={2} className="w-8 px-1 py-1 text-center font-bold">
                    S
                  </th>
                  <th rowSpan={2} className="w-8 px-1 py-1 text-center font-bold">
                    I
                  </th>
                  <th rowSpan={2} className="w-8 px-1 py-1 text-center font-bold">
                    A
                  </th>
                  <th rowSpan={2} className="w-8 px-1 py-1 text-center font-bold">
                    DL
                  </th>
                </>
              )}
            </tr>

            <tr className="bg-slate-50 text-[10px]">
              {days.map((day) => {
                const reason = getHolidayReason(year, month, day, holidays);
                return (
                  <React.Fragment key={day}>
                    <th className={`w-9 px-0.5 py-0.5 text-center ${reason ? 'holiday-cell' : ''}`}>
                      Jam
                    </th>
                    <th className={`w-9 px-0.5 py-0.5 text-center ${reason ? 'holiday-cell' : ''}`}>
                      Ttd
                    </th>
                  </React.Fragment>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {category.employees.length === 0 ? (
              <tr>
                <td
                  colSpan={6 + days.length * 2 + (isLastPeriod ? 4 : 0)}
                  className="py-8 text-center text-slate-500 italic"
                >
                  Belum ada data nama pada kategori {category.label}. Klik &ldquo;Tambah Nama&rdquo;
                  untuk menambahkan baris baru.
                </td>
              </tr>
            ) : (
              category.employees.map((emp, idx) => {
                const recapKey = `${category.id}::${emp.id}::${year}-${month}`;
                const rEntry = recap[recapKey] || {};
                return (
                  <React.Fragment key={emp.id}>
                    <tr>
                      <td rowSpan={2} className="text-center font-medium px-1 py-1">
                        {idx + 1}
                      </td>
                      <td className="px-1.5 py-0.5 font-medium leading-tight">{emp.nama}</td>
                      <td rowSpan={2} className="text-center px-1 py-1">
                        {emp.golongan || '-'}
                      </td>
                      <td className="px-1.5 py-0.5 leading-tight">{emp.jabatanBaris1}</td>
                      <td className="text-center px-1 py-0.5">Pagi</td>

                      {days.map((day) => {
                        const reason = getHolidayReason(year, month, day, holidays);
                        const attKey = `${category.id}::${emp.id}::${year}-${month}::${day}`;
                        const entry = attendance[attKey] || {};
                        return (
                          <React.Fragment key={day}>
                            <td
                              title={reason ? `Libur: ${reason}` : undefined}
                              className={`p-0 ${reason ? 'holiday-cell' : ''}`}
                            >
                              {!reason && (
                                <input
                                  type="text"
                                  value={entry.pagiJam || ''}
                                  onChange={(e) =>
                                    onUpdateAttendance(emp.id, day, 'pagiJam', e.target.value)
                                  }
                                  className="w-full h-5 text-center text-[10px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                                />
                              )}
                            </td>
                            <td
                              title={reason ? `Libur: ${reason}` : undefined}
                              className={`p-0 ${reason ? 'holiday-cell' : ''}`}
                            >
                              {!reason && (
                                <input
                                  type="text"
                                  value={entry.pagiTtd || ''}
                                  onChange={(e) =>
                                    onUpdateAttendance(emp.id, day, 'pagiTtd', e.target.value)
                                  }
                                  className="w-full h-5 text-center text-[10px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                                />
                              )}
                            </td>
                          </React.Fragment>
                        );
                      })}

                      {isLastPeriod && (
                        <>
                          <td rowSpan={2} className="p-0">
                            <input
                              type="text"
                              value={rEntry.s || ''}
                              onChange={(e) => onUpdateRecap(emp.id, 's', e.target.value)}
                              className="w-full h-10 text-center text-[11px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                            />
                          </td>
                          <td rowSpan={2} className="p-0">
                            <input
                              type="text"
                              value={rEntry.i || ''}
                              onChange={(e) => onUpdateRecap(emp.id, 'i', e.target.value)}
                              className="w-full h-10 text-center text-[11px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                            />
                          </td>
                          <td rowSpan={2} className="p-0">
                            <input
                              type="text"
                              value={rEntry.a || ''}
                              onChange={(e) => onUpdateRecap(emp.id, 'a', e.target.value)}
                              className="w-full h-10 text-center text-[11px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                            />
                          </td>
                          <td rowSpan={2} className="p-0">
                            <input
                              type="text"
                              value={rEntry.dl || ''}
                              onChange={(e) => onUpdateRecap(emp.id, 'dl', e.target.value)}
                              className="w-full h-10 text-center text-[11px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                            />
                          </td>
                        </>
                      )}

                      {editMode && (
                        <td rowSpan={2} className="px-1 py-1 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditEmployee(emp)}
                              className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Edit nama"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEmployee(emp)}
                              className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                              title="Hapus nama"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>

                    <tr>
                      <td className="px-1.5 py-0.5 text-[10px] text-slate-700 leading-tight">
                        {emp.nip || '\u00A0'}
                      </td>
                      <td className="px-1.5 py-0.5 leading-tight">
                        {emp.jabatanBaris2 || '\u00A0'}
                      </td>
                      <td className="text-center px-1 py-0.5">Siang</td>

                      {days.map((day) => {
                        const reason = getHolidayReason(year, month, day, holidays);
                        const attKey = `${category.id}::${emp.id}::${year}-${month}::${day}`;
                        const entry = attendance[attKey] || {};
                        return (
                          <React.Fragment key={day}>
                            <td
                              title={reason ? `Libur: ${reason}` : undefined}
                              className={`p-0 ${reason ? 'holiday-cell' : ''}`}
                            >
                              {!reason && (
                                <input
                                  type="text"
                                  value={entry.siangJam || ''}
                                  onChange={(e) =>
                                    onUpdateAttendance(emp.id, day, 'siangJam', e.target.value)
                                  }
                                  className="w-full h-5 text-center text-[10px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                                />
                              )}
                            </td>
                            <td
                              title={reason ? `Libur: ${reason}` : undefined}
                              className={`p-0 ${reason ? 'holiday-cell' : ''}`}
                            >
                              {!reason && (
                                <input
                                  type="text"
                                  value={entry.siangTtd || ''}
                                  onChange={(e) =>
                                    onUpdateAttendance(emp.id, day, 'siangTtd', e.target.value)
                                  }
                                  className="w-full h-5 text-center text-[10px] bg-transparent focus:bg-emerald-50 focus:outline-none"
                                />
                              )}
                            </td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>

        {/* Signature Block */}
        <div
          className="mt-5 flex justify-end pr-8 text-xs text-slate-900"
          style={{ fontFamily: "'Times New Roman', Times, serif" }}
        >
          <div className="w-60">
            <p>
              {settings.city}, {endDay} {monthName} {year}
            </p>
            <p>{settings.principalTitle}</p>
            <div className="h-14" />
            <p className="font-bold">{settings.principalName}</p>
            <p>{settings.principalNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
