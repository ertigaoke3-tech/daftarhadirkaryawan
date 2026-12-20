import React, { useEffect, useState } from 'react';
import { Check, ShieldAlert, Trash2, UserCheck, X } from 'lucide-react';

export interface ClientAccount {
  id: string;
  fullName: string;
  username: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  lastSeenAt?: string | null;
  online?: boolean;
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

  const loadClients = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/auth/clients');
      if (res.ok) {
        const data = await res.json();
        const list: ClientAccount[] = data.clients || [];
        setClients(list);
        onPendingCountChange(list.filter((c) => c.status === 'pending').length);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadClients(false);
    const interval = setInterval(() => {
      void loadClients(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [open]);

  if (!open) return null;

  const onlineCount = clients.filter((c) => c.online).length;

  const handleAction = async (
    id: string,
    action: 'approve' | 'reject' | 'delete',
    label?: string,
  ) => {
    if (action === 'delete') {
      if (!window.confirm(`Hapus akun client ${label || 'ini'} secara permanen?`)) {
        return;
      }
    }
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
          <div className="flex items-center gap-2 flex-wrap">
            <UserCheck className="w-5 h-5 text-emerald-700" />
            <h2 className="font-bold text-slate-800">Kelola &amp; Persetujuan Client</h2>
            {onlineCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {onlineCount} Online
              </span>
            )}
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
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-slate-900">{c.fullName}</p>
                      {c.online ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Online
                        </span>
                      ) : (
                        c.status === 'approved' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            Offline
                          </span>
                        )
                      )}
                    </div>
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
                      onClick={() =>
                        handleAction(c.id, 'delete', `"${c.fullName}" (@${c.username})`)
                      }
                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      title="Hapus akun client"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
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
