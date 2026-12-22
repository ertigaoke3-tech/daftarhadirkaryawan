import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  FileDown,
  LayoutGrid,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Table as TableIcon,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { AppSettings, StudentYearGroup, YearlyStudent } from '../types';
import { parseYearlyClassRosterExcel } from '../utils/studentExcelParser';
import { exportYearlyRosterToPdf } from '../utils/pdfExport';
import { PrintPageConfig, triggerBrowserPrint } from '../utils/printConfig';
import { PrintOptionsSelector } from './PrintOptionsSelector';
import { setArchiveSnapshotGenerator } from '../utils/archiveRegistry';

interface DataSiswaPertahunModuleProps {
  years: StudentYearGroup[];
  settings: AppSettings;
  editMode: boolean;
  onChangeYears: (next: StudentYearGroup[]) => void;
}

export const DataSiswaPertahunModule: React.FC<DataSiswaPertahunModuleProps> = ({
  years,
  settings,
  editMode,
  onChangeYears,
}) => {
  const [selectedYearId, setSelectedYearId] = useState<string>(years[0]?.id || '');
  const [tingkatFilter, setTingkatFilter] = useState<string>('Semua');
  const [kelasFilter, setKelasFilter] = useState<string>('Semua');
  const [viewFormat, setViewFormat] = useState<'ringkas' | 'cetak'>('cetak');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [printConfig, setPrintConfig] = useState<PrintPageConfig>({
    paperSize: 'a4',
    orientation: 'portrait',
  });

  const [newYearOpen, setNewYearOpen] = useState(false);
  const [newYearLabel, setNewYearLabel] = useState('2027/2028');

  const [studentModal, setStudentModal] = useState<{
    open: boolean;
    editing: YearlyStudent | null;
  }>({ open: false, editing: null });
  const [detailStudent, setDetailStudent] = useState<YearlyStudent | null>(null);
  const [formTingkat, setFormTingkat] = useState('Kelas 7');
  const [formKelas, setFormKelas] = useState('7A');
  const [formWali, setFormWali] = useState('');
  const [formNis, setFormNis] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formLp, setFormLp] = useState('L');
  const [formPosition, setFormPosition] = useState<number>(1);

  const activeYear = years.find((y) => y.id === selectedYearId) || years[0];

  const availableClasses = useMemo(() => {
    if (!activeYear) return [];
    const set = new Set<string>();
    activeYear.students.forEach((s) => {
      if (tingkatFilter === 'Semua' || s.tingkat === tingkatFilter) {
        set.add(s.kelas);
      }
    });
    return Array.from(set).sort();
  }, [activeYear, tingkatFilter]);

  const filteredStudents = useMemo(() => {
    if (!activeYear) return [];
    const q = search.trim().toLowerCase();
    return activeYear.students.filter((s) => {
      if (tingkatFilter !== 'Semua' && s.tingkat !== tingkatFilter) return false;
      if (kelasFilter !== 'Semua' && s.kelas !== kelasFilter) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        s.waliKelas.toLowerCase().includes(q)
      );
    });
  }, [activeYear, tingkatFilter, kelasFilter, search]);

  const stats = useMemo(() => {
    if (!activeYear) return { total: 0, l: 0, p: 0 };
    const list = filteredStudents;
    return {
      total: list.length,
      l: list.filter((s) => s.lp === 'L').length,
      p: list.filter((s) => s.lp === 'P').length,
    };
  }, [activeYear, filteredStudents]);

  useEffect(() => {
    setArchiveSnapshotGenerator(async () => {
      if (!activeYear || filteredStudents.length === 0) return null;
      const out = exportYearlyRosterToPdf(
        activeYear.tahunAjaran,
        filteredStudents,
        settings,
        true,
      );
      if (!out) return null;
      return {
        folderName: `Data Siswa TA ${activeYear.tahunAjaran}`,
        ...out,
      };
    });
    return () => setArchiveSnapshotGenerator(null);
  }, [activeYear, filteredStudents, settings]);

  const groupedByClass = useMemo(() => {
    const map = new Map<string, YearlyStudent[]>();
    filteredStudents.forEach((s) => {
      const list = map.get(s.kelas) || [];
      list.push(s);
      map.set(s.kelas, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredStudents]);

  const handleAddYear = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newYearLabel.trim();
    if (!label) return;
    const id = `ta-${label.replace(/[^a-zA-Z0-9]/g, '-')}-${Date.now()}`;
    onChangeYears([...years, { id, tahunAjaran: label, students: [] }]);
    setSelectedYearId(id);
    setTingkatFilter('Semua');
    setKelasFilter('Semua');
    setNewYearOpen(false);
  };

  const handleDeleteYear = () => {
    if (!activeYear) return;
    if (
      !window.confirm(
        `Hapus Tahun Ajaran ${activeYear.tahunAjaran} beserta ${activeYear.students.length} data siswanya?`,
      )
    ) {
      return;
    }
    const next = years.filter((y) => y.id !== activeYear.id);
    onChangeYears(next);
    setSelectedYearId(next[0]?.id || '');
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !activeYear) return;
    const files = Array.from(fileList).slice(0, 30);
    setUploading(true);
    setError(null);
    try {
      const allParsed: YearlyStudent[] = [];
      for (const file of files) {
        const parsed = await parseYearlyClassRosterExcel(file);
        allParsed.push(...parsed);
      }
      if (allParsed.length === 0) {
        setError('Tidak ditemukan data siswa pada file Excel yang diunggah.');
        return;
      }
      const detectedTingkat = new Set(allParsed.map((p) => p.tingkat));
      const kept = activeYear.students.filter((s) => !detectedTingkat.has(s.tingkat));
      const merged = [...kept, ...allParsed];
      onChangeYears(
        years.map((y) => (y.id === activeYear.id ? { ...y, students: merged } : y)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file Excel.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const openAddStudent = () => {
    const defaultKelas = kelasFilter !== 'Semua' ? kelasFilter : '7A';
    const classCount = activeYear
      ? activeYear.students.filter(
          (s) => s.kelas.toUpperCase() === defaultKelas.toUpperCase(),
        ).length
      : 0;
    setStudentModal({ open: true, editing: null });
    setFormTingkat(tingkatFilter !== 'Semua' ? tingkatFilter : 'Kelas 7');
    setFormKelas(defaultKelas);
    setFormWali('');
    setFormNis('');
    setFormNama('');
    setFormLp('L');
    setFormPosition(classCount + 1);
  };

  const openEditStudent = (s: YearlyStudent) => {
    const classStudents = activeYear
      ? activeYear.students.filter((st) => st.kelas.toUpperCase() === s.kelas.toUpperCase())
      : [];
    const pos = classStudents.findIndex((st) => st.id === s.id);
    setStudentModal({ open: true, editing: s });
    setFormTingkat(s.tingkat);
    setFormKelas(s.kelas);
    setFormWali(s.waliKelas);
    setFormNis(s.nis);
    setFormNama(s.nama);
    setFormLp(s.lp || 'L');
    setFormPosition(pos >= 0 ? pos + 1 : 1);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeYear || !formNama.trim()) return;
    const targetKelas = formKelas.trim() || '-';
    const remaining = studentModal.editing
      ? activeYear.students.filter((s) => s.id !== studentModal.editing!.id)
      : [...activeYear.students];

    const item: YearlyStudent = studentModal.editing
      ? {
          ...studentModal.editing,
          tingkat: formTingkat,
          kelas: targetKelas,
          waliKelas: formWali.trim(),
          nis: formNis.trim(),
          nama: formNama.trim().toUpperCase(),
          lp: formLp,
        }
      : {
          id: `ys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tingkat: formTingkat,
          kelas: targetKelas,
          waliKelas: formWali.trim(),
          nis: formNis.trim(),
          nama: formNama.trim().toUpperCase(),
          lp: formLp,
        };

    const classIndices: number[] = [];
    remaining.forEach((s, i) => {
      if (s.kelas.toUpperCase() === targetKelas.toUpperCase()) classIndices.push(i);
    });

    const desiredPos = Math.max(1, Number(formPosition) || classIndices.length + 1);
    let insertIdx = remaining.length;
    if (classIndices.length > 0) {
      if (desiredPos <= 1) {
        insertIdx = classIndices[0];
      } else if (desiredPos > classIndices.length) {
        insertIdx = classIndices[classIndices.length - 1] + 1;
      } else {
        insertIdx = classIndices[desiredPos - 1];
      }
    }

    const nextStudents = [...remaining];
    nextStudents.splice(insertIdx, 0, item);
    onChangeYears(
      years.map((y) => (y.id === activeYear.id ? { ...y, students: nextStudents } : y)),
    );
    setStudentModal({ open: false, editing: null });
  };

  const handleDeleteStudent = (s: YearlyStudent) => {
    if (!activeYear) return;
    if (!window.confirm(`Hapus siswa "${s.nama}" (${s.kelas})?`)) return;
    onChangeYears(
      years.map((y) =>
        y.id === activeYear.id
          ? { ...y, students: y.students.filter((x) => x.id !== s.id) }
          : y,
      ),
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">DATA SISWA PERTAHUN</h2>
            <p className="text-xs text-slate-500">
              Data siswa per Tahun Ajaran (2026/2027 Kelas 7, 8, 9 tersedia). Tambahkan tahun baru
              atau upload file Excel (.xlsx) untuk memperbarui data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editMode && (
              <button
                type="button"
                onClick={() => setNewYearOpen(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Tahun
              </button>
            )}
            {editMode && activeYear && (
              <label className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Membaca Excel...' : 'Upload Excel'}</span>
                <input type="file" accept=".xlsx" multiple onChange={handleUploadExcel} className="hidden" />
              </label>
            )}
            {editMode && activeYear && (
              <button
                type="button"
                onClick={openAddStudent}
                className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Siswa
              </button>
            )}
            {editMode && activeYear && years.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteYear}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Hapus Tahun
              </button>
            )}

            {activeYear && filteredStudents.length > 0 && (
              <>
                <PrintOptionsSelector value={printConfig} onChange={setPrintConfig} />
                <button
                  type="button"
                  onClick={() =>
                    exportYearlyRosterToPdf(
                      activeYear.tahunAjaran,
                      filteredStudents,
                      settings,
                    )
                  }
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  Cetak PDF
                </button>
                <button
                  type="button"
                  onClick={() => triggerBrowserPrint(printConfig)}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>

        {/* Year Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {years.map((y) => {
              const active = y.id === activeYear?.id;
              return (
                <button
                  key={y.id}
                  type="button"
                  onClick={() => {
                    setSelectedYearId(y.id);
                    setTingkatFilter('Semua');
                    setKelasFilter('Semua');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>TA {y.tahunAjaran}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {y.students.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64 md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, kelas, wali kelas..."
              className="w-full pl-9 pr-8 py-1.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        {activeYear && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {['Semua', 'Kelas 7', 'Kelas 8', 'Kelas 9'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTingkatFilter(t);
                    setKelasFilter('Semua');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    tingkatFilter === t
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}

              <select
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Rombel ({availableClasses.length})</option>
                {availableClasses.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewFormat('cetak')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    viewFormat === 'cetak'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Format Cetak
                </button>
                <button
                  type="button"
                  onClick={() => setViewFormat('ringkas')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    viewFormat === 'ringkas'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  Tabel Edit
                </button>
              </div>
              <div className="text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg font-medium shrink-0">
                Total: <strong>{stats.total}</strong> (L: {stats.l} / P: {stats.p})
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Content: Format Cetak vs Tabel Edit */}
      {viewFormat === 'cetak' ? (
        <div className="space-y-6">
          {groupedByClass.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500 italic">
              Belum ada data siswa. Klik &ldquo;Upload Excel&rdquo; atau &ldquo;Tambah Siswa&rdquo;.
            </div>
          ) : (
            groupedByClass.map(([kelas, list]) => {
              const wali = list[0]?.waliKelas || '-';
              const countL = list.filter((s) => s.lp === 'L').length;
              const countP = list.filter((s) => s.lp === 'P').length;
              return (
                <div
                  key={kelas}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs overflow-x-auto print:border-0 print:shadow-none print:p-0 print-page-break"
                >
                  <div
                    className="max-w-4xl mx-auto text-slate-900"
                    style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
                  >
                    <div className="text-center font-bold text-sm leading-snug mb-3">
                      <p>DAFTAR NAMA</p>
                      <p>KELAS {kelas}</p>
                      <p>TAHUN AJARAN {activeYear?.tahunAjaran}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[11px] font-bold mb-1.5">
                      <span>WALI KELAS : {wali}</span>
                      <span>MATA PELAJARAN : ________________________</span>
                    </div>

                    <table className="attendance-table text-[11px] text-slate-900">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="w-8 py-1 text-center font-bold">NO</th>
                          <th className="w-16 py-1 text-center font-bold">NIS</th>
                          <th className="py-1 px-2 text-center font-bold">NAMA</th>
                          <th className="w-9 py-1 text-center font-bold">L/P</th>
                          {Array.from({ length: 10 }).map((_, i) => (
                            <th key={i} className="w-7 py-1 text-center font-bold">
                              &nbsp;
                            </th>
                          ))}
                          <th className="w-16 py-1 text-center font-bold">KET</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((s, idx) => (
                          <tr
                            key={s.id}
                            onClick={() => setDetailStudent(s)}
                            className="hover:bg-emerald-50/70 cursor-pointer transition-colors"
                            title="Klik untuk melihat detail siswa"
                          >
                            <td className="py-0.5 text-center">{idx + 1}</td>
                            <td className="py-0.5 text-center font-mono text-[10px]">
                              {s.nis || ''}
                            </td>
                            <td className="py-0.5 px-1.5">{s.nama.toUpperCase()}</td>
                            <td className="py-0.5 text-center">{s.lp}</td>
                            {Array.from({ length: 10 }).map((_, i) => (
                              <td key={i} className="py-0.5">
                                &nbsp;
                              </td>
                            ))}
                            <td className="py-0.5">&nbsp;</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="mt-1.5 text-[11px] font-bold flex gap-6">
                      <span>L = {countL}</span>
                      <span>P = {countP}</span>
                      <span>Jumlah = {list.length}</span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-8 text-[11px] px-4">
                      <div>
                        <p>Mengetahui,</p>
                        <p>{settings.principalTitle}</p>
                        <div className="h-14" />
                        <p className="font-bold">{settings.principalName}</p>
                        <p>{settings.principalNip}</p>
                      </div>
                      <div className="pl-16">
                        <p>{settings.city}, ........................</p>
                        <p>Guru Mata Pelajaran</p>
                        <div className="h-14" />
                        <p>........................................</p>
                        <p>NIP.</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <th className="px-3 py-2.5 text-center w-12">No</th>
              <th className="px-3 py-2.5 text-center w-20">Tingkat</th>
              <th className="px-3 py-2.5 text-center w-20">Kelas</th>
              <th className="px-3 py-2.5 text-center w-24">NIS</th>
              <th className="px-3 py-2.5">Nama Siswa</th>
              <th className="px-3 py-2.5 text-center w-14">L/P</th>
              <th className="px-3 py-2.5">Wali Kelas</th>
              {editMode && <th className="px-3 py-2.5 text-center w-20">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={editMode ? 8 : 7} className="py-10 text-center text-slate-500 italic">
                  Belum ada data siswa. Klik &ldquo;Upload Excel&rdquo; atau &ldquo;Tambah
                  Siswa&rdquo;.
                </td>
              </tr>
            ) : (
              filteredStudents.map((s, idx) => (
                <tr
                  key={s.id}
                  onClick={() => setDetailStudent(s)}
                  className="hover:bg-emerald-50/70 cursor-pointer transition-colors"
                  title="Klik untuk melihat detail siswa"
                >
                  <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                  <td className="px-3 py-2 text-center">{s.tingkat}</td>
                  <td className="px-3 py-2 text-center font-semibold">{s.kelas}</td>
                  <td className="px-3 py-2 text-center font-mono">{s.nis || '-'}</td>
                  <td className="px-3 py-2 font-semibold text-slate-900">{s.nama.toUpperCase()}</td>
                  <td className="px-3 py-2 text-center">{s.lp}</td>
                  <td className="px-3 py-2 text-slate-600">{s.waliKelas || '-'}</td>
                  {editMode && (
                    <td
                      className="px-3 py-2 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditStudent(s)}
                          className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          title="Edit siswa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(s)}
                          className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                          title="Hapus siswa"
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
        </div>
      )}

      {/* Add Year Modal */}
      {newYearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="font-bold text-slate-800">Tambah Tahun Ajaran Baru</h3>
              <button
                type="button"
                onClick={() => setNewYearOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddYear} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newYearLabel}
                  onChange={(e) => setNewYearLabel(e.target.value)}
                  placeholder="Contoh: 2027/2028"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewYearOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Buat Tahun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Student Modal */}
      {studentModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="font-bold text-slate-800">
                {studentModal.editing ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModal({ open: false, editing: null })}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tingkat</label>
                  <select
                    value={formTingkat}
                    onChange={(e) => setFormTingkat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Kelas 7">Kelas 7</option>
                    <option value="Kelas 8">Kelas 8</option>
                    <option value="Kelas 9">Kelas 9</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kelas</label>
                  <input
                    type="text"
                    required
                    value={formKelas}
                    onChange={(e) => setFormKelas(e.target.value)}
                    placeholder="7A"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">NIS</label>
                  <input
                    type="text"
                    value={formNis}
                    onChange={(e) => setFormNis(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">L / P</label>
                  <select
                    value={formLp}
                    onChange={(e) => setFormLp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="L">L</option>
                    <option value="P">P</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Siswa <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Wali Kelas
                </label>
                <input
                  type="text"
                  value={formWali}
                  onChange={(e) => setFormWali(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Posisi Nomor Urut di Kelas {formKelas || '-'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={formPosition}
                  onChange={(e) => setFormPosition(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Isi nomor urut (misal 5, 7, atau 9) untuk menyisipkan siswa di tengah daftar kelas.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStudentModal({ open: false, editing: null })}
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

      {detailStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailStudent(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-emerald-700 text-white">
              <div className="min-w-0">
                <h3 className="font-bold text-sm truncate">{detailStudent.nama}</h3>
                <p className="text-[11px] text-emerald-100">
                  {detailStudent.tingkat} • Kelas {detailStudent.kelas}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="p-1.5 rounded-lg hover:bg-emerald-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Nama Siswa</span>
                <span className="col-span-2 font-semibold text-slate-900">
                  {detailStudent.nama}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">NIS</span>
                <span className="col-span-2 font-mono text-slate-800">
                  {detailStudent.nis || '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Tingkat / Kelas</span>
                <span className="col-span-2 text-slate-800">
                  {detailStudent.tingkat} / {detailStudent.kelas}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Jenis Kelamin</span>
                <span className="col-span-2 text-slate-800">
                  {detailStudent.lp === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5">
                <span className="text-slate-500">Wali Kelas</span>
                <span className="col-span-2 text-slate-800">
                  {detailStudent.waliKelas || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
