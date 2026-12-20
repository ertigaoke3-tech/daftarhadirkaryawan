import React, { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ArchiveFileItem, ArchiveFolder } from '../types';
import { deleteRemoteFile, downloadFileItem, uploadRemoteFile } from '../utils/fileSync';

const MAX_FILES_LIMIT = 30;

interface ArsipModuleProps {
  folders: ArchiveFolder[];
  editMode: boolean;
  onChangeFolders: (next: ArchiveFolder[], notice?: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ArsipModule: React.FC<ArsipModuleProps> = ({
  folders,
  editMode,
  onChangeFolders,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>(folders[0]?.id || '');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeFolder = folders.find((f) => f.id === selectedFolderId) || folders[0];

  const filteredFiles = (activeFolder?.files || []).filter((file) => {
    const q = search.trim().toLowerCase();
    return !q || file.fileName.toLowerCase().includes(q);
  });

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const created: ArchiveFolder = {
      id: `arsip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      createdAt: new Date().toLocaleDateString('id-ID'),
      files: [],
    };
    const next = [created, ...folders];
    onChangeFolders(next, `Folder "${trimmed}" dibuat dan tersimpan!`);
    setSelectedFolderId(created.id);
    setNewFolderName('');
    setNewFolderOpen(false);
  };

  const handleDeleteFolder = (folder: ArchiveFolder) => {
    if (
      !window.confirm(
        `Hapus folder "${folder.name}" beserta ${folder.files.length} file di dalamnya?`,
      )
    ) {
      return;
    }
    const next = folders.filter((f) => f.id !== folder.id);
    onChangeFolders(next, `Folder "${folder.name}" dihapus.`);
    if (activeFolder?.id === folder.id) {
      setSelectedFolderId(next[0]?.id || '');
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !activeFolder) return;

    const remaining = Math.max(0, MAX_FILES_LIMIT - activeFolder.files.length);
    if (remaining === 0) {
      setNotice(`Batas maksimal ${MAX_FILES_LIMIT} file di folder ini sudah tercapai.`);
      e.target.value = '';
      return;
    }

    const selected = Array.from(fileList).slice(0, Math.min(MAX_FILES_LIMIT, remaining));
    setUploading(true);
    setNotice(null);
    try {
      const items: ArchiveFileItem[] = [];
      for (const file of selected) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Gagal membaca file'));
          reader.readAsDataURL(file);
        });
        const id = `af-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const fileType = file.type || 'application/octet-stream';
        await uploadRemoteFile(id, file.name, fileType, dataUrl);
        items.push({
          id,
          fileName: file.name,
          fileType,
          fileSize: file.size,
          uploadedAt: new Date().toLocaleDateString('id-ID'),
          dataUrl,
        });
      }
      const next = folders.map((f) =>
        f.id === activeFolder.id ? { ...f, files: [...items, ...f.files] } : f,
      );
      onChangeFolders(next, `${items.length} file arsip otomatis tersimpan!`);
      setNotice(`${items.length} file berhasil diunggah dan tersimpan otomatis.`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteFile = (fileId: string) => {
    if (!activeFolder) return;
    void deleteRemoteFile(fileId);
    const next = folders.map((f) =>
      f.id === activeFolder.id ? { ...f, files: f.files.filter((x) => x.id !== fileId) } : f,
    );
    onChangeFolders(next, 'File arsip dihapus.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Archive className="w-5 h-5 text-emerald-700" />
            <span>ARSIP SEKOLAH</span>
          </h2>
          <p className="text-xs text-slate-500">
            Buat folder arsip dan unggah hingga {MAX_FILES_LIMIT} file per folder. Semua file
            otomatis tersimpan.
          </p>
        </div>

        {editMode && (
          <button
            type="button"
            onClick={() => setNewFolderOpen(true)}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Tambah Folder</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Folder List */}
        <div
          className={`lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Daftar Folder ({folders.length})
          </p>
          {folders.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 italic">
              Belum ada folder arsip. Klik &ldquo;Tambah Folder&rdquo; untuk membuat folder baru.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
              {folders.map((folder) => {
                const active = folder.id === activeFolder?.id;
                return (
                  <div
                    key={folder.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition ${
                      active
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolderId(folder.id);
                        setMobileShowDetail(true);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-1 text-left flex items-center gap-2.5 min-w-0 cursor-pointer"
                    >
                      <Folder
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-emerald-100' : 'text-amber-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{folder.name}</p>
                        <p
                          className={`text-[11px] ${
                            active ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          {folder.files.length} file • {folder.createdAt}
                        </p>
                      </div>
                    </button>
                    {editMode && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          active
                            ? 'text-white/80 hover:bg-white/20 hover:text-white'
                            : 'text-rose-600 hover:bg-rose-50'
                        }`}
                        title="Hapus folder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Folder Content */}
        <div
          className={`lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileShowDetail(false)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Folder</span>
          </button>
          {activeFolder ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Folder className="w-5 h-5 text-amber-500" />
                    <span>{activeFolder.name}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeFolder.files.length}/{MAX_FILES_LIMIT} file tersimpan
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari file..."
                      className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  {editMode && (
                    <label className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs">
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploading
                          ? 'Mengunggah...'
                          : `Upload File (${activeFolder.files.length}/${MAX_FILES_LIMIT})`}
                      </span>
                      <input
                        type="file"
                        multiple
                        onChange={handleUploadFiles}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {notice && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 font-medium">
                  {notice}
                </div>
              )}

              {filteredFiles.length === 0 ? (
                <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                  <Folder className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600">
                    Folder &ldquo;{activeFolder.name}&rdquo; masih kosong
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Klik &ldquo;Upload File&rdquo; untuk mengunggah hingga {MAX_FILES_LIMIT} file
                    sekaligus.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                  {filteredFiles.map((item) => (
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
                              setNotice(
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
                            onClick={() => handleDeleteFile(item.id)}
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
            <div className="py-16 text-center text-sm text-slate-500">
              Pilih atau buat folder arsip di sebelah kiri untuk mulai mengunggah file.
            </div>
          )}
        </div>
      </div>

      {newFolderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="font-bold text-slate-800">Tambah Folder Arsip</h3>
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Folder
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Contoh: SK Tahun 2026 / Arsip BOS"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewFolderOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Buat Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
