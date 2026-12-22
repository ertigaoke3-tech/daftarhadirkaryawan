import React, { useEffect, useState } from 'react';
import {
  FileDown,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AppSettings, EventAttendanceConfig, EventColWidths, EventEmployee } from '../types';
import { exportEventAttendanceToPdf } from '../utils/pdfExport';
import { PrintPageConfig, triggerBrowserPrint } from '../utils/printConfig';
import { PrintOptionsSelector } from './PrintOptionsSelector';
import { setArchiveSnapshotGenerator } from '../utils/archiveRegistry';

interface EventAttendanceModuleProps {
  config: EventAttendanceConfig;
  settings: AppSettings;
  editMode: boolean;
  onChange: (next: EventAttendanceConfig) => void;
}

export const EventAttendanceModule: React.FC<EventAttendanceModuleProps> = ({
  config,
  settings,
  editMode,
  onChange,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<EventEmployee | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formNik, setFormNik] = useState('');
  const [formNip, setFormNip] = useState('');
  const [formJabatan, setFormJabatan] = useState('Guru');
  const [formPosition, setFormPosition] = useState<number>(config.employees.length + 1);
  const [printConfig, setPrintConfig] = useState<PrintPageConfig>({
    paperSize: 'a4',
    orientation: 'portrait',
  });

  useEffect(() => {
    setArchiveSnapshotGenerator(async () => {
      const out = await exportEventAttendanceToPdf(config, settings, true);
      const kegiatanTitle = config.kegiatan.trim();
      return {
        folderName: kegiatanTitle
          ? `Daftar Hadir - ${kegiatanTitle}`
          : 'Daftar Hadir Guru & Pegawai',
        ...out,
      };
    });
    return () => setArchiveSnapshotGenerator(null);
  }, [config, settings]);

  const colWidths: Required<EventColWidths> = {
    no: config.colWidths?.no ?? 10,
    nama: config.colWidths?.nama ?? 58,
    nik: config.colWidths?.nik ?? 30,
    nip: config.colWidths?.nip ?? 40,
    jabatan: config.colWidths?.jabatan ?? 26,
    ttd: config.colWidths?.ttd ?? 40,
  };

  const updateColWidth = (key: keyof EventColWidths, value: number) => {
    const clamped = Math.max(6, Math.min(120, Math.round(value)));
    onChange({
      ...config,
      colWidths: { ...colWidths, [key]: clamped },
    });
  };

  const startResizeColumn = (key: keyof EventColWidths, e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidthMm = colWidths[key];
    const pxPerMm = 3.78;
    const onMouseMove = (moveEvt: MouseEvent) => {
      const deltaMm = (moveEvt.clientX - startX) / pxPerMm;
      updateColWidth(key, startWidthMm + deltaMm);
    };
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const openAdd = () => {
    setEditingEmp(null);
    setFormNama('');
    setFormNik('');
    setFormNip('');
    setFormJabatan('Guru');
    setFormPosition(config.employees.length + 1);
    setModalOpen(true);
  };

  const openEdit = (emp: EventEmployee) => {
    const idx = config.employees.findIndex((e) => e.id === emp.id);
    setEditingEmp(emp);
    setFormNama(emp.nama);
    setFormNik(emp.nik);
    setFormNip(emp.nip);
    setFormJabatan(emp.jabatan);
    setFormPosition(idx >= 0 ? idx + 1 : 1);
    setModalOpen(true);
  };

  const handleSaveEmp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) return;
    if (editingEmp) {
      const rest = config.employees.filter((item) => item.id !== editingEmp.id);
      const updatedItem: EventEmployee = {
        ...editingEmp,
        nama: formNama.trim(),
        nik: formNik.trim(),
        nip: formNip.trim(),
        jabatan: formJabatan.trim() || '-',
      };
      const insertIdx = Math.max(0, Math.min(rest.length, (Number(formPosition) || 1) - 1));
      const nextList = [...rest];
      nextList.splice(insertIdx, 0, updatedItem);
      onChange({ ...config, employees: nextList });
    } else {
      const newItem: EventEmployee = {
        id: `ev-${Date.now()}`,
        nama: formNama.trim(),
        nik: formNik.trim(),
        nip: formNip.trim(),
        jabatan: formJabatan.trim() || '-',
      };
      const insertIdx = Math.max(
        0,
        Math.min(config.employees.length, (Number(formPosition) || config.employees.length + 1) - 1),
      );
      const nextList = [...config.employees];
      nextList.splice(insertIdx, 0, newItem);
      onChange({ ...config, employees: nextList });
    }
    setModalOpen(false);
  };

  const handleDeleteEmp = (emp: EventEmployee) => {
    if (!window.confirm(`Hapus "${emp.nama}" dari daftar hadir ini?`)) return;
    onChange({
      ...config,
      employees: config.employees.filter((e) => e.id !== emp.id),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Daftar Hari Guru dan Pegawai (Kegiatan / Rapat)
            </h2>
            <p className="text-xs text-slate-500">
              Format Tahun Ajaran {settings.year}/{settings.year + 1} • Tambah/kurangi nama otomatis
              menyesuaikan nomor &amp; tabel tanda tangan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => onChange({ ...config, showNik: false })}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  !config.showNik
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tanpa NIK (Sheet 1)
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...config, showNik: true })}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  config.showNik
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dengan NIK (Sheet 2)
              </button>
            </div>

            {editMode && (
              <button
                type="button"
                onClick={openAdd}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Nama
              </button>
            )}

            <PrintOptionsSelector value={printConfig} onChange={setPrintConfig} />

            <button
              type="button"
              onClick={() => exportEventAttendanceToPdf(config, settings)}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Cetak PDF
            </button>

            <button
              type="button"
              onClick={() => triggerBrowserPrint(printConfig)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>

        {/* Event Info Editor */}
        {editMode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Kegiatan</label>
              <input
                type="text"
                value={config.kegiatan}
                onChange={(e) => onChange({ ...config, kegiatan: e.target.value })}
                placeholder="Contoh: Rapat Dinas Awal Tahun"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Hari, Tanggal
              </label>
              <input
                type="text"
                value={config.hariTanggal}
                onChange={(e) => onChange({ ...config, hariTanggal: e.target.value })}
                placeholder="Contoh: Selasa, 08 September 2026"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Jam (WIB)</label>
              <input
                type="text"
                value={config.jam}
                onChange={(e) => onChange({ ...config, jam: e.target.value })}
                placeholder="Contoh: 08.00"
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
                placeholder="Contoh: 08 September 2026"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* Document Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs text-slate-900 overflow-x-auto print-clean-sheet print:overflow-visible">
        <div
          className="max-w-4xl mx-auto"
          style={{ fontFamily: "'Times New Roman', Times, serif" }}
        >
          {/* Kop Surat */}
          <div className="mb-4">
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

          <h3 className="text-center font-bold text-base uppercase tracking-wide mb-3">
            DAFTAR HADIR GURU DAN PEGAWAI
          </h3>

          <div className="text-center text-sm font-bold space-y-1 mb-4">
            <p>KEGIATAN : {config.kegiatan || '_________________________________________'}</p>
            <p>
              HARI, TANGGAL : {config.hariTanggal || '________________'} &nbsp;&nbsp; JAM :{' '}
              {config.jam || '______'} WIB
            </p>
          </div>

          {editMode && (
            <div className="no-print mb-3 p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center gap-2 text-[11px] font-sans">
              <span className="font-bold text-slate-700 mr-1">Lebar Kolom (mm):</span>
              {(
                [
                  ['no', 'NO'],
                  ['nama', 'NAMA'],
                  ...(config.showNik ? [['nik', 'NIK']] : []),
                  ['nip', 'NIP'],
                  ['jabatan', 'JABATAN'],
                  ['ttd', 'TTD'],
                ] as Array<[keyof EventColWidths, string]>
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
                  <span className="font-semibold text-slate-600">{label}</span>
                  <input
                    type="number"
                    min={6}
                    max={120}
                    value={colWidths[key]}
                    onChange={(e) => updateColWidth(key, Number(e.target.value))}
                    className="w-12 text-center border border-slate-200 rounded px-1 py-0.5 text-slate-800"
                  />
                </label>
              ))}
              <button
                type="button"
                onClick={() => onChange({ ...config, colWidths: undefined })}
                className="px-2 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg cursor-pointer"
              >
                Reset
              </button>
              <span className="text-slate-400 hidden sm:inline">
                (atau geser garis kanan judul kolom)
              </span>
            </div>
          )}

          <table className="attendance-table text-xs text-slate-900" style={{ tableLayout: 'fixed' }}>
            <thead>
              <tr className="bg-slate-50">
                <th
                  className="py-2 text-center font-bold relative select-none"
                  style={{ width: `${colWidths.no}mm` }}
                >
                  NO
                  {editMode && (
                    <span
                      onMouseDown={(e) => startResizeColumn('no', e)}
                      className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                      title="Geser untuk ubah lebar kolom"
                    />
                  )}
                </th>
                <th
                  className="py-2 px-2 text-center font-bold relative select-none"
                  style={{ width: `${colWidths.nama}mm` }}
                >
                  N A M A
                  {editMode && (
                    <span
                      onMouseDown={(e) => startResizeColumn('nama', e)}
                      className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                      title="Geser untuk ubah lebar kolom"
                    />
                  )}
                </th>
                {config.showNik && (
                  <th
                    className="py-2 px-2 text-center font-bold relative select-none"
                    style={{ width: `${colWidths.nik}mm` }}
                  >
                    NIK
                    {editMode && (
                      <span
                        onMouseDown={(e) => startResizeColumn('nik', e)}
                        className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                        title="Geser untuk ubah lebar kolom"
                      />
                    )}
                  </th>
                )}
                <th
                  className="py-2 px-2 text-center font-bold relative select-none"
                  style={{ width: `${colWidths.nip}mm` }}
                >
                  N I P
                  {editMode && (
                    <span
                      onMouseDown={(e) => startResizeColumn('nip', e)}
                      className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                      title="Geser untuk ubah lebar kolom"
                    />
                  )}
                </th>
                <th
                  className="py-2 px-2 text-center font-bold relative select-none"
                  style={{ width: `${colWidths.jabatan}mm` }}
                >
                  JABATAN
                  {editMode && (
                    <span
                      onMouseDown={(e) => startResizeColumn('jabatan', e)}
                      className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                      title="Geser untuk ubah lebar kolom"
                    />
                  )}
                </th>
                <th
                  className="py-2 px-2 text-center font-bold relative select-none"
                  style={{ width: `${colWidths.ttd}mm` }}
                >
                  TANDA TANGAN
                  {editMode && (
                    <span
                      onMouseDown={(e) => startResizeColumn('ttd', e)}
                      className="no-print absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-500/40"
                      title="Geser untuk ubah lebar kolom"
                    />
                  )}
                </th>
                {editMode && (
                  <th className="w-16 py-2 px-1 text-center font-bold no-print">AKSI</th>
                )}
              </tr>
            </thead>
            <tbody>
              {config.employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={(config.showNik ? 6 : 5) + (editMode ? 1 : 0)}
                    className="py-8 text-center text-slate-500 italic"
                  >
                    Belum ada nama. Aktifkan mode Edit dan klik &ldquo;Tambah Nama&rdquo;.
                  </td>
                </tr>
              ) : (
                config.employees.map((emp, idx) => (
                  <tr key={emp.id}>
                    <td className="py-2 text-center">{idx + 1}</td>
                    <td className="py-2 px-2">{emp.nama}</td>
                    {config.showNik && (
                      <td className="py-2 px-2 text-center">{emp.nik || '-'}</td>
                    )}
                    <td className="py-2 px-2 text-center">{emp.nip || '-'}</td>
                    <td className="py-2 px-2 text-center">{emp.jabatan || '-'}</td>
                    <td
                      className={`py-2 px-1.5 ${
                        (idx + 1) % 2 === 0 ? 'text-center' : 'text-left'
                      }`}
                    >
                      {idx + 1}
                    </td>
                    {editMode && (
                      <td className="py-1 px-1 text-center no-print">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(emp)}
                            className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                            title="Edit baris"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEmp(emp)}
                            className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus baris"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="mt-6 flex justify-end pr-8 text-sm">
            <div className="w-64">
              <p>
                {settings.city}, {config.tanggalTtd || '___________________'}
              </p>
              <p>{settings.principalTitle}</p>
              <div className="h-16" />
              <p className="font-bold">{settings.principalName}</p>
              <p>{settings.principalNip}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Employee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 no-print">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                {editingEmp ? 'Edit Data Guru / Pegawai' : 'Tambah Guru / Pegawai'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEmp} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NIK (opsional)
                </label>
                <input
                  type="text"
                  value={formNik}
                  onChange={(e) => setFormNik(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NIP / NIGTT (opsional)
                </label>
                <input
                  type="text"
                  value={formNip}
                  onChange={(e) => setFormNip(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Jabatan</label>
                <input
                  type="text"
                  value={formJabatan}
                  onChange={(e) => setFormJabatan(e.target.value)}
                  placeholder="Guru / Staf TU / PPPK / GTT / PTT"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Posisi Nomor Urut (1 -{' '}
                  {editingEmp
                    ? Math.max(1, config.employees.length)
                    : config.employees.length + 1}
                  )
                </label>
                <input
                  type="number"
                  min={1}
                  max={
                    editingEmp
                      ? Math.max(1, config.employees.length)
                      : config.employees.length + 1
                  }
                  value={formPosition}
                  onChange={(e) => setFormPosition(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Isi nomor urut (misal 5, 6, atau 32) untuk menyisipkan nama di tengah tabel.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
