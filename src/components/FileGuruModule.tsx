import React, { useMemo, useState } from 'react';
import { Download, FileText, FolderOpen, Search, Trash2, Upload, User } from 'lucide-react';
import { CategoryGroup, EmployeeFileItem, EventEmployee } from '../types';

interface FileGuruModuleProps {
  categories: CategoryGroup[];
  eventEmployees: EventEmployee[];
  files: EmployeeFileItem[];
  editMode: boolean;
  onAddFile: (item: EmployeeFileItem) => void;
  onDeleteFile: (id: string) => void;
}

interface UnifiedPerson {
  key: string;
  nama: string;
  nip: string;
  info: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FileGuruModule: React.FC<FileGuruModuleProps> = ({
  categories,
  eventEmployees,
  files,
  editMode,
  onAddFile,
  onDeleteFile,
}) => {
  const people = useMemo<UnifiedPerson[]>(() => {
    const map = new Map<string, UnifiedPerson>();
    categories.forEach((cat) => {
      cat.employees.forEach((emp) => {
        const k = emp.nama.trim().toLowerCase();
        if (!map.has(k)) {
          map.set(k, {
            key: k,
            nama: emp.nama,
            nip: emp.nip || '-',
            info: `${cat.label} • ${emp.jabatanBaris1}`,
          });
        }
      });
    });
    eventEmployees.forEach((ev) => {
      const k = ev.nama.trim().toLowerCase();
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          nama: ev.nama,
          nip: ev.nip || '-',
          info: ev.jabatan || 'Guru / Pegawai',
        });
      }
    });
    return Array.from(map.values());
  }, [categories, eventEmployees]);

  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>(people[0]?.key || '');
  const [uploading, setUploading] = useState(false);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.info.toLowerCase().includes(q),
    );
  }, [people, search]);

  const selectedPerson =
    people.find((p) => p.key === selectedKey) || filteredPeople[0] || people[0];

  const personFiles = useMemo(
    () => (selectedPerson ? files.filter((f) => f.employeeKey === selectedPerson.key) : []),
    [files, selectedPerson],
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !selectedPerson) return;
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Gagal membaca file'));
          reader.readAsDataURL(file);
        });
        onAddFile({
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          employeeKey: selectedPerson.key,
          employeeName: selectedPerson.nama,
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: file.size,
          uploadedAt: new Date().toLocaleDateString('id-ID'),
          dataUrl,
        });
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">FILE Guru &amp; Karyawan</h2>
          <p className="text-xs text-slate-500">
            Daftar nama otomatis diambil dari Data Guru &amp; Pegawai. Pilih nama di sebelah kiri
            lalu upload berkas/dokumen (PDF, Word, Excel, Foto).
          </p>
        </div>
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200">
          Total: {people.length} Nama • {files.length} File Tersimpan
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Automatic List of Guru & Karyawan */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP, atau jabatan..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1">
            {filteredPeople.map((person, idx) => {
              const count = files.filter((f) => f.employeeKey === person.key).length;
              const isSelected = selectedPerson?.key === person.key;
              return (
                <button
                  key={person.key}
                  type="button"
                  onClick={() => setSelectedKey(person.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-700 text-white'
                      : 'hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {idx + 1}. {person.nama}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {person.info} {person.nip !== '-' ? `• ${person.nip}` : ''}
                    </p>
                  </div>
                  {count > 0 && (
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {count} file
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Upload & File List for Selected Person */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          {selectedPerson ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{selectedPerson.nama}</h3>
                    <p className="text-xs text-slate-500">
                      {selectedPerson.info} • {selectedPerson.nip}
                    </p>
                  </div>
                </div>

                {editMode && (
                  <label className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 cursor-pointer shadow-xs">
                    <Upload className="w-4 h-4" />
                    <span>{uploading ? 'Mengunggah...' : 'Upload File'}</span>
                    <input
                      type="file"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {personFiles.length === 0 ? (
                <div className="py-14 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                  <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600">
                    Belum ada file untuk {selectedPerson.nama}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Klik tombol &ldquo;Upload File&rdquo; di kanan atas untuk menambahkan dokumen.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                  {personFiles.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {item.fileName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatBytes(item.fileSize)} • Diunggah {item.uploadedAt}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={item.dataUrl}
                          download={item.fileName}
                          className="px-2.5 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh
                        </a>
                        {editMode && (
                          <button
                            type="button"
                            onClick={() => onDeleteFile(item.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Hapus file"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500 text-center py-10">
              Tidak ada data guru atau karyawan.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
