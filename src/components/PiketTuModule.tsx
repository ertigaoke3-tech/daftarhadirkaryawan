import React, { useEffect, useState } from 'react';
import { Calendar, FileDown, Plus, Printer, Trash2, UserPlus } from 'lucide-react';
import { AppSettings, PiketTuConfig } from '../types';
import { exportPiketTuToPdf } from '../utils/pdfExport';
import { PrintPageConfig, triggerBrowserPrint } from '../utils/printConfig';
import { PrintOptionsSelector } from './PrintOptionsSelector';
import { setArchiveSnapshotGenerator } from '../utils/archiveRegistry';

interface PiketTuModuleProps {
  config: PiketTuConfig;
  settings: AppSettings;
  editMode: boolean;
  onChange: (next: PiketTuConfig) => void;
}

export const PiketTuModule: React.FC<PiketTuModuleProps> = ({
  config,
  settings,
  editMode,
  onChange,
}) => {
  const [printConfig, setPrintConfig] = useState<PrintPageConfig>({
    paperSize: 'a4',
    orientation: 'portrait',
    marginCss: '20mm',
  });

  useEffect(() => {
    setArchiveSnapshotGenerator(async () => {
      const out = await exportPiketTuToPdf(config, settings, true);
      return {
        folderName: config.dateRangeLabel
          ? `Jadwal Piket TU (${config.dateRangeLabel})`
          : 'Jadwal Piket TU',
        ...out,
      };
    });
    return () => setArchiveSnapshotGenerator(null);
  }, [config, settings]);

  const updateGroupDate = (groupId: string, hariTanggal: string) => {
    onChange({
      ...config,
      groups: config.groups.map((g) => (g.id === groupId ? { ...g, hariTanggal } : g)),
    });
  };

  const updateMemberName = (groupId: string, memberId: string, nama: string) => {
    onChange({
      ...config,
      groups: config.groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: g.members.map((m) => (m.id === memberId ? { ...m, nama } : m)),
            }
          : g,
      ),
    });
  };

  const addMember = (groupId: string) => {
    onChange({
      ...config,
      groups: config.groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: [
                ...g.members,
                { id: `pt-m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, nama: '' },
              ],
            }
          : g,
      ),
    });
  };

  const removeMember = (groupId: string, memberId: string) => {
    onChange({
      ...config,
      groups: config.groups.map((g) =>
        g.id === groupId
          ? { ...g, members: g.members.filter((m) => m.id !== memberId) }
          : g,
      ),
    });
  };

  const addGroup = () => {
    onChange({
      ...config,
      groups: [
        ...config.groups,
        {
          id: `pt-g-${Date.now()}`,
          hariTanggal: 'Hari/ Tanggal Baru',
          members: [{ id: `pt-m-${Date.now()}`, nama: 'Nama Staff TU' }],
        },
      ],
    });
  };

  const removeGroup = (groupId: string) => {
    if (!window.confirm('Hapus kelompok jadwal piket ini?')) return;
    onChange({
      ...config,
      groups: config.groups.filter((g) => g.id !== groupId),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-4 print:max-w-none print:p-0 print:m-0">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-700" />
              <span>JADWAL PIKET STAFF TU</span>
            </h2>
            <p className="text-xs text-slate-500">
              Edit tanggal, hari, dan daftar nama petugas piket Staff TU secara langsung
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editMode && (
              <button
                type="button"
                onClick={addGroup}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Hari
              </button>
            )}
            <PrintOptionsSelector
              value={printConfig}
              onChange={(next) => setPrintConfig({ ...next, marginCss: '20mm' })}
            />
            <button
              type="button"
              onClick={() => exportPiketTuToPdf(config, settings)}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Cetak PDF
            </button>
            <button
              type="button"
              onClick={() => triggerBrowserPrint({ ...printConfig, marginCss: '20mm' })}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>

        {editMode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Judul</label>
              <input
                type="text"
                value={config.title}
                onChange={(e) => onChange({ ...config, title: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subjudul</label>
              <input
                type="text"
                value={config.subtitle}
                onChange={(e) => onChange({ ...config, subtitle: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rentang Tanggal
              </label>
              <input
                type="text"
                value={config.dateRangeLabel}
                onChange={(e) => onChange({ ...config, dateRangeLabel: e.target.value })}
                placeholder="Tanggal 25 - 27 Maret 2026"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tanggal Tanda Tangan
              </label>
              <input
                type="text"
                value={config.tanggalTtd}
                onChange={(e) => onChange({ ...config, tanggalTtd: e.target.value })}
                placeholder="Pare, 17 Maret 2026"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* Document Sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs text-slate-900 overflow-x-auto print-clean-sheet print:overflow-visible">
        <div
          className="max-w-4xl mx-auto"
          style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
          {/* Kop Surat */}
          <div className="mb-5">
            <div className="relative flex items-center justify-center pb-1.5 min-h-[108px]">
              <img
                src="/logo-kediri.png"
                alt="Logo Kabupaten Kediri"
                className="w-24 h-26 object-contain sm:absolute sm:left-3"
              />
              <div className="text-center leading-[1.22] sm:pl-20">
                <p className="font-normal text-[14pt] uppercase tracking-[0.06em]">
                  {settings.schoolHeaderLine1}
                </p>
                <p className="font-bold text-[16pt] uppercase">{settings.schoolHeaderLine2}</p>
                <p className="font-bold text-[16pt] uppercase">{settings.schoolName}</p>
                <p className="font-normal text-[10pt]">{settings.schoolAddress}</p>
                <p className="font-normal text-[10pt]">{settings.schoolNssNpsn}</p>
                <p className="font-normal text-[10pt]">
                  {/^website\s*:/i.test(settings.schoolContact)
                    ? settings.schoolContact
                    : `Website : ${settings.schoolContact}`}
                </p>
              </div>
            </div>
            <div className="border-t border-slate-900" />
            <div className="border-t-[3px] border-slate-900 mt-[2px]" />
          </div>

          <div className="text-center mb-5 leading-snug">
            <h3 className="font-bold text-[14pt] uppercase">{config.title}</h3>
            <p className="font-bold text-[12pt] uppercase">{config.subtitle}</p>
            <p className="text-[12pt]">{config.dateRangeLabel}</p>
          </div>

          <div className="space-y-5">
            {config.groups.map((group) => (
              <div key={group.id} className="space-y-1.5">
                {editMode && (
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                      <span className="text-xs font-bold text-slate-600 shrink-0">
                        Hari/Tanggal:
                      </span>
                      <input
                        type="text"
                        value={group.hariTanggal}
                        onChange={(e) => updateGroupDate(group.id, e.target.value)}
                        className="flex-1 px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => addMember(group.id)}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Tambah Nama
                      </button>
                      {config.groups.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeGroup(group.id)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Hapus hari ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <table className="w-full border-collapse border border-slate-900 text-[11pt]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-900 w-12 py-1.5 text-center font-bold">
                        NO
                      </th>
                      <th className="border border-slate-900 py-1.5 px-3 text-center font-bold">
                        NAMA
                      </th>
                      <th className="border border-slate-900 w-52 py-1.5 px-2 text-center font-bold">
                        HARI/TANGGAL
                      </th>
                      <th className="border border-slate-900 w-40 py-1.5 px-2 text-center font-bold">
                        TTD
                      </th>
                      {editMode && (
                        <th className="border border-slate-900 w-14 py-1.5 text-center font-bold no-print">
                          AKSI
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {group.members.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="border border-slate-900 py-1.5 text-center">{idx + 1}</td>
                        <td className="border border-slate-900 py-1 px-2">
                          {editMode ? (
                            <input
                              type="text"
                              value={m.nama}
                              onChange={(e) => updateMemberName(group.id, m.id, e.target.value)}
                              placeholder="Nama Petugas TU"
                              className="w-full px-2 py-0.5 text-[11pt] border border-transparent hover:border-slate-300 focus:border-emerald-600 rounded focus:outline-none bg-transparent"
                            />
                          ) : (
                            <span>{m.nama || '-'}</span>
                          )}
                        </td>
                        <td className="border border-slate-900 py-1.5 px-2 text-center">
                          {group.hariTanggal}
                        </td>
                        <td
                          className={`border border-slate-900 py-1.5 px-2 ${
                            (idx + 1) % 2 === 0 ? 'text-center' : 'text-left'
                          }`}
                        >
                          {idx + 1}
                        </td>
                        {editMode && (
                          <td className="border border-slate-900 py-1 text-center no-print">
                            <button
                              type="button"
                              onClick={() => removeMember(group.id, m.id)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Hapus nama"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-end pr-6">
            <div className="w-64 text-[12pt]">
              <p>{config.tanggalTtd}</p>
              <p>{settings.principalTitle}</p>
              <div className="h-16" />
              <p className="font-bold">{settings.principalName}</p>
              <p>{settings.principalNip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
