import React, { useEffect, useState } from 'react';
import { Check, ShieldAlert, Trash2, UserCheck, X } from 'lucide-react';

export interface ClientAccount {
  id: string;
  fullName: string;
  username: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

interface AdminApprovalModalProps {
  open: boolean;
  onClose: () => void;
  onPendingCountChange: (count: number) => void;
}

export const AdminApprovalModal: React.FC<AdminApprovalModalProps> = ({
  open,
  onClose,
  onPendingCountChange,
}) => {
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [loading, setLoading] = useState(false);

  const loadClients = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/clients');
      if (res.ok) {
        const data = await res.json();
        const list: ClientAccount[] = data.clients || [];
        setClients(list);
        onPendingCountChange(list.filter((c) => c.status === 'pending').length);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadClients();
    }
  }, [open]);

  if (!open) return null;

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'delete') => {
    const res = await fetch('/api/auth/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      const data = await res.json();
      const list: ClientAccount[] = data.clients || [];
      setClients(list);
      onPendingCountChange(list.filter((c) => c.status === 'pending').length);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-700" />
            <h2 className="font-bold text-slate-800">Persetujuan Pendaftaran Akun Client</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          {loading ? (
            <p className="text-sm text-slate-500 text-center py-8">Memuat daftar akun...</p>
          ) : clients.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              <ShieldAlert className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              Belum ada client yang mendaftar.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
              {clients.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{c.fullName}</p>
                    <p className="text-xs text-slate-500">
                      Username: <strong className="font-mono text-slate-700">{c.username}</strong> •{' '}
                      <span
                        className={`font-semibold ${
                          c.status === 'approved'
                            ? 'text-emerald-700'
                            : c.status === 'rejected'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {c.status === 'approved'
                          ? 'Disetujui'
                          : c.status === 'rejected'
                            ? 'Ditolak'
                            : 'Menunggu Persetujuan'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {c.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleAction(c.id, 'approve')}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                    )}
                    {c.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleAction(c.id, 'reject')}
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Tolak
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAction(c.id, 'delete')}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="Hapus akun"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
