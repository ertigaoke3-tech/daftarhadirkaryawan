import React, { useState } from 'react';
import { X, CalendarOff, Plus, Trash2, Building2, RotateCcw } from 'lucide-react';
import { AppSettings, Holiday } from '../types';

interface SettingsModalProps {
  open: boolean;
  initialTab: 'holidays' | 'school';
  settings: AppSettings;
  holidays: Holiday[];
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onAddHoliday: (date: string, description: string) => void;
  onRemoveHoliday: (id: string) => void;
  onResetAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab,
  settings,
  holidays,
  onClose,
  onUpdateSettings,
  onAddHoliday,
  onRemoveHoliday,
  onResetAll,
}) => {
  const [tab, setTab] = useState<'holidays' | 'school'>(initialTab);
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayDesc, setHolidayDesc] = useState('');
  const [formSettings, setFormSettings] = useState<AppSettings>(settings);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setFormSettings(settings);
    }
  }, [open, initialTab, settings]);

  if (!open) return null;

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDate) return;
    onAddHoliday(holidayDate, holidayDesc.trim() || 'Hari Libur');
    setHolidayDate('');
    setHolidayDesc('');
  };

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formSettings);
    onClose();
  };

  const sortedHolidays = [...holidays].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('holidays')}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'holidays'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <CalendarOff className="w-4 h-4" />
              Hari Libur ({holidays.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('school')}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'school'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Identitas Sekolah
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {tab === 'holidays' ? (
            <div className="space-y-4">
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
                <strong>Otomatis:</strong> Hari <strong>Sabtu</strong> dan <strong>Minggu</strong>{' '}
                sudah otomatis diarsir abu-abu sesuai bulan &amp; tahun yang dipilih. Tambahkan
                tanggal libur nasional / cuti bersama di bawah ini agar kolom tanggal tersebut juga
                otomatis terarsir abu-abu.
              </div>

              <form onSubmit={handleAddHoliday} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="date"
                  required
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <input
                  type="text"
                  value={holidayDesc}
                  onChange={(e) => setHolidayDesc(e.target.value)}
                  placeholder="Keterangan (mis: Libur Nasional)"
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah
                </button>
              </form>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200">
                {sortedHolidays.length === 0 ? (
                  <p className="p-4 text-sm text-slate-500 text-center">
                    Belum ada tanggal libur tambahan.
                  </p>
                ) : (
                  sortedHolidays.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-slate-800 bg-slate-200/80 px-2 py-0.5 rounded">
                          {h.date}
                        </span>
                        <span className="text-slate-700">{h.description}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveHoliday(h.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Hapus hari libur"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveSchool} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nama Sekolah
                </label>
                <input
                  type="text"
                  required
                  value={formSettings.schoolName}
                  onChange={(e) => setFormSettings({ ...formSettings, schoolName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Kop Baris 1 (Pemkab)
                  </label>
                  <input
                    type="text"
                    value={formSettings.schoolHeaderLine1}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, schoolHeaderLine1: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Kop Baris 2 (Dinas)
                  </label>
                  <input
                    type="text"
                    value={formSettings.schoolHeaderLine2}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, schoolHeaderLine2: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Alamat Sekolah (Kop Surat)
                </label>
                <input
                  type="text"
                  value={formSettings.schoolAddress}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, schoolAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Kontak / Website (Kop Surat)
                </label>
                <input
                  type="text"
                  value={formSettings.schoolContact}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, schoolContact: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Kota / Kecamatan (Tanda Tangan)
                  </label>
                  <input
                    type="text"
                    required
                    value={formSettings.city}
                    onChange={(e) => setFormSettings({ ...formSettings, city: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jabatan Penandatangan
                  </label>
                  <input
                    type="text"
                    required
                    value={formSettings.principalTitle}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, principalTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={formSettings.principalName}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, principalName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={formSettings.principalNip}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, principalNip: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Reset seluruh data nama guru/pegawai & hari libur ke data awal Excel?',
                      )
                    ) {
                      onResetAll();
                      onClose();
                    }
                  }}
                  className="px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Awal
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    Simpan Pengaturan
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
