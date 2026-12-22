import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  Trash2,
  Upload,
  User,
  Users,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { AppSettings, StudentDatabaseState } from '../types';
import { formatTanggalLahirIndo, parseStudentExcelFile } from '../utils/studentExcelParser';
import { exportStudentDatabaseToPdf } from '../utils/pdfExport';
import { setArchiveSnapshotGenerator } from '../utils/archiveRegistry';

interface DataSiswaLengkapModuleProps {
  database?: StudentDatabaseState;
  settings: AppSettings;
  editMode: boolean;
  onUpdateDatabase: (next: StudentDatabaseState | undefined) => void;
}

export const DataSiswaLengkapModule: React.FC<DataSiswaLengkapModuleProps> = ({
  database,
  settings,
  editMode,
  onUpdateDatabase,
}) => {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<
    NonNullable<StudentDatabaseState['students']>[number] | null
  >(null);

  const students = database?.students || [];

  useEffect(() => {
    setArchiveSnapshotGenerator(async () => {
      if (students.length === 0) return null;
      const out = exportStudentDatabaseToPdf(students, settings, true);
      return {
        folderName: 'Data Siswa Lengkap',
        ...out,
      };
    });
    return () => setArchiveSnapshotGenerator(null);
  }, [students, settings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        s.nomorInduk.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        s.namaOrangTua.toLowerCase().includes(q) ||
        s.alamat.toLowerCase().includes(q),
    );
  }, [students, search]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 30);
    setLoading(true);
    setError(null);
    try {
      const allStudents = [];
      const fileNames: string[] = [];
      const sheetNames: string[] = [];
      let headers: string[] = [];
      for (const file of files) {
        const parsed = await parseStudentExcelFile(file);
        if (parsed.students.length > 0) {
          allStudents.push(...parsed.students);
          fileNames.push(file.name);
          sheetNames.push(parsed.sheetName);
          if (headers.length === 0) headers = parsed.headers;
        }
      }
      if (allStudents.length === 0) {
        setError('Tidak ditemukan baris data siswa pada file Excel yang dipilih.');
        return;
      }
      onUpdateDatabase({
        fileName: fileNames.join(', '),
        sheetName: sheetNames.join(', '),
        uploadedAt: new Date().toLocaleString('id-ID'),
        headers,
        students: allStudents,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file Excel.');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">DATA SISWA LENGKAP</h2>
          <p className="text-xs text-slate-500">
            Upload file Excel (.xlsx) di sini. Seluruh surat siswa (Surat Tugas Siswa, Surat
            Keterangan Siswa, Surat Keterangan PIP, dan Surat Kuasa PIP) akan otomatis membaca data
            dari sini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editMode && (
            <label className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 shadow-xs cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{loading ? 'Membaca Excel...' : 'Upload File Excel (.xlsx)'}</span>
              <input type="file" accept=".xlsx" multiple onChange={handleUpload} className="hidden" />
            </label>
          )}
          {editMode && database && students.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Hapus data siswa hasil upload Excel?')) {
                  onUpdateDatabase(undefined);
                }
              }}
              className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Hapus Data
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {database && students.length > 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              <span>
                File: <strong>{database.fileName}</strong> (Sheet:{' '}
                <strong>{database.sheetName}</strong>) • <strong>{students.length} Siswa</strong>{' '}
                terdeteksi • Diunggah {database.uploadedAt}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NISN, kelas..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="px-3 py-2.5 text-center w-10">No.</th>
                  <th className="px-3 py-2.5">Nama Siswa</th>
                  <th className="px-3 py-2.5 text-center">NIPD</th>
                  <th className="px-3 py-2.5 text-center">NISN</th>
                  <th className="px-3 py-2.5">Tempat Lahir</th>
                  <th className="px-3 py-2.5">Tanggal Lahir</th>
                  <th className="px-3 py-2.5">
                    Alamat Lengkap (Alamat, RT, RW, Nomer Rumah, Kecamatan)
                  </th>
                  <th className="px-3 py-2.5">Data Ayah (Nama dan Pekerjaan)</th>
                  <th className="px-3 py-2.5">Data Ibu (Nama dan Pekerjaan)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((s, idx) => {
                  const tempat =
                    s.tempatLahir || (s.ttl ? s.ttl.split(',')[0]?.trim() : '') || '-';
                  const rawTanggal =
                    s.tanggalLahir ||
                    (s.ttl && s.ttl.includes(',')
                      ? s.ttl.split(',').slice(1).join(',').trim()
                      : '') ||
                    '';
                  const tanggal = formatTanggalLahirIndo(rawTanggal) || '-';
                  const dataAyah =
                    [(s.namaAyah || '').toUpperCase(), s.pekerjaanAyah].filter(Boolean).join(' — ') ||
                    '-';
                  const dataIbu =
                    [(s.namaIbu || '').toUpperCase(), s.pekerjaanIbu].filter(Boolean).join(' — ') ||
                    '-';
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedStudent(s)}
                      className="hover:bg-emerald-50/70 cursor-pointer transition-colors"
                      title="Klik untuk melihat detail siswa"
                    >
                      <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {s.nama.toUpperCase()}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">{s.nomorInduk || '-'}</td>
                      <td className="px-3 py-2 text-center font-mono">{s.nisn || '-'}</td>
                      <td className="px-3 py-2">{tempat}</td>
                      <td className="px-3 py-2">{tanggal}</td>
                      <td className="px-3 py-2 max-w-sm" title={s.alamat}>
                        {s.alamat || '-'}
                      </td>
                      <td className="px-3 py-2">{dataAyah}</td>
                      <td className="px-3 py-2">{dataIbu}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <FileSpreadsheet className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">Belum Ada Data Siswa Lengkap</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Klik tombol <strong>Upload File Excel (.xlsx)</strong> di kanan atas untuk membaca
            daftar siswa secara otomatis. Setelah diupload, data langsung tersedia di seluruh surat
            siswa.
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
            <Users className="w-3.5 h-3.5" />
            <span>Mendukung kolom: Nama, NISN, NIS, Kelas, TTL, JK, Orang Tua, Alamat, KIP, Rekening</span>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-emerald-700 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <User className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate">{selectedStudent.nama.toUpperCase()}</h3>
                  <p className="text-[11px] text-emerald-100">
                    Kelas {selectedStudent.kelas || '-'} • NISN {selectedStudent.nisn || '-'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg hover:bg-emerald-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Nama Lengkap</span>
                <span className="col-span-2 font-semibold text-slate-900">
                  {selectedStudent.nama.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">NIPD / NISN</span>
                <span className="col-span-2 font-mono text-slate-800">
                  {selectedStudent.nomorInduk || '-'} / {selectedStudent.nisn || '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Kelas / JK</span>
                <span className="col-span-2 text-slate-800">
                  {selectedStudent.kelas || '-'} ({selectedStudent.jenisKelamin || '-'})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Tempat Lahir</span>
                <span className="col-span-2 text-slate-800">
                  {selectedStudent.tempatLahir ||
                    (selectedStudent.ttl ? selectedStudent.ttl.split(',')[0]?.trim() : '') ||
                    '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Tanggal Lahir</span>
                <span className="col-span-2 text-slate-800">
                  {formatTanggalLahirIndo(
                    selectedStudent.tanggalLahir ||
                      (selectedStudent.ttl && selectedStudent.ttl.includes(',')
                        ? selectedStudent.ttl.split(',').slice(1).join(',').trim()
                        : ''),
                  ) || '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Data Ayah</span>
                <span className="col-span-2 text-slate-800">
                  {[(selectedStudent.namaAyah || '').toUpperCase(), selectedStudent.pekerjaanAyah]
                    .filter(Boolean)
                    .join(' — ') || '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Data Ibu</span>
                <span className="col-span-2 text-slate-800">
                  {[(selectedStudent.namaIbu || '').toUpperCase(), selectedStudent.pekerjaanIbu]
                    .filter(Boolean)
                    .join(' — ') || '-'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Alamat</span>
                <span className="col-span-2 text-slate-800">{selectedStudent.alamat || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5">
                <span className="text-slate-500">KIP / Rekening</span>
                <span className="col-span-2 font-mono text-slate-800">
                  {[selectedStudent.noKip, selectedStudent.noRekening].filter(Boolean).join(' / ') ||
                    '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
