import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Download, FileText, FolderOpen, Search, Trash2, Upload, User } from 'lucide-react';
import { CategoryGroup, EmployeeFileItem, EventEmployee } from '../types';
import { GOLONGAN_OPTIONS, isKpFileName, isKepalaSekolah } from '../utils/rankSort';
import { downloadFileItem, uploadRemoteFile } from '../utils/fileSync';

const MAX_FILES_LIMIT = 30;

interface FileGuruModuleProps {
  categories: CategoryGroup[];
  eventEmployees: EventEmployee[];
  files: EmployeeFileItem[];
  editMode: boolean;
  onAddFiles: (items: EmployeeFileItem[], options?: { isKp?: boolean; newGolongan?: string }) => void;
  onDeleteFile: (id: string) => void;
}

interface UnifiedPerson {
  key: string;
  nama: string;
  nip: string;
  golongan: string;
  info: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function normalizeNipKey(nip: string): string | null {
  const digits = (nip || '').replace(/\D/g, '');
  return digits.length >= 10 ? `nip:${digits}` : null;
}

function normalizeNameKey(nama: string): string {
  return (nama || '')
    .toLowerCase()
    .replace(/[.,']/g, ' ')
    .replace(/\b(s\s*pd\s*i?|s\s*si|s\s*kom|s\s*sos|s\s*s|s\s*i\s*pust|m\s*pd|drs|dra|gr)\b/g, ' ')
    .replace(/\bmasyhida\b/g, 'masyida')
    .replace(/\bn\s+d\s+l\b/g, 'ndl')
    .replace(/\beny\b/g, 'eni')
    .replace(/\brofik\s+atul\b.*$/g, 'rofik atul')
    .replace(/\s+/g, ' ')
    .trim();
}

export const FileGuruModule: React.FC<FileGuruModuleProps> = ({
  categories,
  eventEmployees,
  files,
  editMode,
  onAddFiles,
  onDeleteFile,
}) => {
  const people = useMemo<UnifiedPerson[]>(() => {
    const map = new Map<string, UnifiedPerson>();
    const nipIndex = new Map<string, string>();
    const nameIndex = new Map<string, string>();

    const registerPerson = (
      nama: string,
      nip: string,
      golongan: string,
      info: string,
    ) => {
      const nipKey = normalizeNipKey(nip);
      const nameKey = normalizeNameKey(nama);
      const existingKey =
        (nipKey && nipIndex.get(nipKey)) || nameIndex.get(nameKey);
      if (existingKey) return;

      const canonicalKey = nama.trim().toLowerCase();
      map.set(canonicalKey, {
        key: canonicalKey,
        nama,
        nip: nip || '-',
        golongan: golongan || '-',
        info,
      });
      if (nipKey) nipIndex.set(nipKey, canonicalKey);
      if (nameKey) nameIndex.set(nameKey, canonicalKey);
    };

    categories.forEach((cat) => {
      cat.employees.forEach((emp) => {
        registerPerson(
          emp.nama,
          emp.nip,
          emp.golongan || '-',
          `${cat.label} • ${emp.jabatanBaris1}`,
        );
      });
    });

    eventEmployees.forEach((ev) => {
      registerPerson(
        ev.nama,
        ev.nip,
        '-',
        ev.jabatan || 'Guru / Pegawai',
      );
    });

    return Array.from(map.values());
  }, [categories, eventEmployees]);

  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>(people[0]?.key || '');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isKpUpload, setIsKpUpload] = useState(false);
  const [kpGolongan, setKpGolongan] = useState('IV/c');
  const [kpNotice, setKpNotice] = useState<string | null>(null);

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

    const remainingSlots = Math.max(0, MAX_FILES_LIMIT - personFiles.length);
    if (remainingSlots === 0) {
      setKpNotice(`Batas maksimal ${MAX_FILES_LIMIT} file untuk ${selectedPerson.nama} sudah tercapai.`);
      e.target.value = '';
      return;
    }

    const selectedArray = Array.from(fileList).slice(0, Math.min(MAX_FILES_LIMIT, remainingSlots));
    const truncated = fileList.length > selectedArray.length;

    setUploading(true);
    setKpNotice(null);
    try {
      let triggeredKp = false;
      const newItems: EmployeeFileItem[] = [];
      for (const file of selectedArray) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Gagal membaca file'));
          reader.readAsDataURL(file);
        });
        const detectedKp = isKpUpload || isKpFileName(file.name);
        if (detectedKp) triggeredKp = true;
        const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const fileType = file.type || 'application/octet-stream';
        await uploadRemoteFile(id, file.name, fileType, dataUrl);
        newItems.push({
          id,
          employeeKey: selectedPerson.key,
          employeeName: selectedPerson.nama,
          fileName: file.name,
          fileType,
          fileSize: file.size,
          uploadedAt: new Date().toLocaleDateString('id-ID'),
          dataUrl,
        });
      }

      if (newItems.length > 0) {
        onAddFiles(newItems, {
          isKp: triggeredKp,
          newGolongan: isKpUpload ? kpGolongan : undefined,
        });
      }

      if (triggeredKp) {
        const isKepsek = isKepalaSekolah({ jabatanBaris1: selectedPerson.info });
        setKpNotice(
          isKepsek
            ? `${newItems.length} file diunggah (KP). Kepala Sekolah tetap berada di posisi paling atas.`
            : `${newItems.length} file diunggah (KP). Urutan daftar guru otomatis diperbarui sesuai golongan tertinggi (IV/d, IV/c, dst).`,
        );
      } else if (truncated) {
        setKpNotice(
          `Berhasil mengunggah ${newItems.length} file (batas maksimal ${MAX_FILES_LIMIT} file per orang).`,
        );
      } else {
        setKpNotice(`Berhasil mengunggah ${newItems.length} file dan tersimpan otomatis.`);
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
        <div
          className={`lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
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
                  onClick={() => {
                    setSelectedKey(person.key);
                    setMobileShowDetail(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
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
                      {person.golongan !== '-' ? `[${person.golongan}] ` : ''}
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
        <div
          className={`lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileShowDetail(false)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Nama</span>
          </button>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isKpUpload}
                        onChange={(e) => setIsKpUpload(e.target.checked)}
                        className="accent-emerald-700"
                      />
                      <Award className="w-3.5 h-3.5 text-amber-700" />
                      <span>Kenaikan Pangkat (KP)</span>
                    </label>
                    {isKpUpload && (
                      <select
                        value={kpGolongan}
                        onChange={(e) => setKpGolongan(e.target.value)}
                        className="px-2.5 py-1.5 border border-amber-300 rounded-xl text-xs font-bold bg-white"
                        title="Pilih Golongan Baru"
                      >
                        {GOLONGAN_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            Gol. {g}
                          </option>
                        ))}
                      </select>
                    )}
                    <label className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 cursor-pointer shadow-xs">
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploading
                          ? 'Mengunggah...'
                          : `Upload File (${personFiles.length}/${MAX_FILES_LIMIT})`}
                      </span>
                      <input
                        type="file"
                        multiple
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>

              {kpNotice && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 font-medium">
                  {kpNotice}
                </div>
              )}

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
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await downloadFileItem(item.id, item.dataUrl, item.fileName);
                            if (!ok) {
                              setKpNotice(
                                'File tidak ditemukan di server. Pastikan KV Binding APP_STATE terpasang di Cloudflare.',
                              );
                            }
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh
                        </button>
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
