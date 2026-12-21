import React, { useEffect, useState } from 'react';
import { X, UserPlus, Save } from 'lucide-react';
import { Employee } from '../types';

interface EmployeeModalProps {
  open: boolean;
  initial?: Employee | null;
  categoryLabel: string;
  totalCount: number;
  initialPosition?: number;
  onClose: () => void;
  onSave: (data: Omit<Employee, 'id'>, position?: number) => void;
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  open,
  initial,
  categoryLabel,
  totalCount,
  initialPosition,
  onClose,
  onSave,
}) => {
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [golongan, setGolongan] = useState('-');
  const [jabatanBaris1, setJabatanBaris1] = useState('');
  const [jabatanBaris2, setJabatanBaris2] = useState('');
  const [position, setPosition] = useState<number>(totalCount + 1);

  useEffect(() => {
    if (open) {
      setNama(initial?.nama || '');
      setNip(initial?.nip || '');
      setGolongan(initial?.golongan || '-');
      setJabatanBaris1(initial?.jabatanBaris1 || '');
      setJabatanBaris2(initial?.jabatanBaris2 || '');
      setPosition(initial ? initialPosition || 1 : totalCount + 1);
    }
  }, [open, initial, totalCount, initialPosition]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    const maxPos = initial ? Math.max(1, totalCount) : totalCount + 1;
    const clampedPos = Math.max(1, Math.min(maxPos, Number(position) || maxPos));
    onSave(
      {
        nama: nama.trim(),
        nip: nip.trim(),
        golongan: golongan.trim() || '-',
        jabatanBaris1: jabatanBaris1.trim(),
        jabatanBaris2: jabatanBaris2.trim() || undefined,
      },
      clampedPos,
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-700" />
            <h2 className="font-bold text-slate-800">
              {initial ? 'Edit Data' : 'Tambah Nama Baru'} — {categoryLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nama Lengkap &amp; Gelar <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: BUDI SANTOSO, S.Pd."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">NIP (opsional)</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="NIP. 19800101 200501 1 001"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Golongan</label>
              <input
                type="text"
                value={golongan}
                onChange={(e) => setGolongan(e.target.value)}
                placeholder="IV/a atau -"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Jabatan (Baris 1)
              </label>
              <input
                type="text"
                value={jabatanBaris1}
                onChange={(e) => setJabatanBaris1(e.target.value)}
                placeholder="Contoh: Guru IPA"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Jabatan (Baris 2 / opsional)
              </label>
              <input
                type="text"
                value={jabatanBaris2}
                onChange={(e) => setJabatanBaris2(e.target.value)}
                placeholder="Contoh: Wk. Humas"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Posisi Nomor Urut (1 - {initial ? Math.max(1, totalCount) : totalCount + 1})
            </label>
            <input
              type="number"
              min={1}
              max={initial ? Math.max(1, totalCount) : totalCount + 1}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Isi nomor urut (misal 5, 6, atau 32) untuk menyisipkan nama di tengah tabel.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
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
  );
};
