import React, { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  UserPlus,
  CheckCircle2,
} from 'lucide-react';

interface PinGateProps {
  onSuccess: (role?: 'admin' | 'client') => void;
}

export const PinGate: React.FC<PinGateProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !pin.trim()) {
      setError('Username dan PIN wajib diisi.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, pin }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Username atau PIN akses salah.');
        setPin('');
        return;
      }
      onSuccess(data.role);
    } catch {
      setError('Gagal terhubung ke server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || !pin.trim()) {
      setError('Nama lengkap, Username, dan PIN wajib diisi.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, username, pin }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Gagal mendaftar.');
        return;
      }
      setSuccessMsg(data.message || 'Pendaftaran berhasil! Menunggu persetujuan Admin.');
      setFullName('');
      setUsername('');
      setPin('');
    } catch {
      setError('Gagal terhubung ke server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-4 pb-14">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-b from-emerald-700 to-emerald-800 px-6 py-7 text-white text-center">
          <div className="mx-auto w-24 h-24 rounded-full bg-white p-1.5 shadow-lg mb-3 flex items-center justify-center overflow-hidden">
            <img
              src="/logo-smpn4pare.jpg"
              alt="Logo SMP Negeri 4 Pare"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Sistem Administrasi Sekolah</h1>
          <p className="text-emerald-100 text-sm mt-1">SMP NEGERI 4 PARE — CANDRA PURA</p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`py-3 transition cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Masuk (Login)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`py-3 transition cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-emerald-700 border-b-2 border-emerald-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Daftar Akun Client
          </button>
        </div>

        <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="p-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="fullname-input"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="fullname-input"
                type="text"
                autoFocus
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Nama guru / pegawai"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="username-input"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="username-input"
                type="text"
                autoFocus={mode === 'login'}
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan username"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pin-input" className="block text-sm font-semibold text-slate-700 mb-1.5">
              PIN Akses Web
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="current-password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan PIN"
                className="w-full pl-10 pr-12 py-2.5 tracking-[0.2em] font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                title={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {mode === 'login' ? (
              <>
                <ShieldCheck className="w-5 h-5" />
                {loading ? 'Memverifikasi...' : 'Masuk ke Aplikasi'}
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                {loading ? 'Mengirim Pendaftaran...' : 'Ajukan Pendaftaran'}
              </>
            )}
          </button>
        </form>
      </div>

      <p
        className="absolute bottom-4 right-5 text-[14px] font-bold text-sky-400 drop-shadow-sm select-none"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        Created By YAFI REYHAN
      </p>
    </div>
  );
};
