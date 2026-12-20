import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  ClipboardCheck,
  FileBadge,
  Briefcase,
  Users,
  GraduationCap,
  FileSignature,
  LogOut,
  CheckCircle2,
  Pencil,
  Save,
  CalendarCheck,
} from 'lucide-react';
import { INITIAL_STATE } from './data/initialData';
import {
  AppSettings,
  AppState,
  DayAttendance,
  Employee,
  MenuKey,
  RecapEntry,
} from './types';
import { PinGate } from './components/PinGate';
import { HomeView } from './components/HomeView';
import { AttendanceModule } from './components/AttendanceModule';
import { EventAttendanceModule } from './components/EventAttendanceModule';
import { LettersModule } from './components/LettersModule';
import { EmployeeModal } from './components/EmployeeModal';
import { SettingsModal } from './components/SettingsModal';

const LOCAL_STORAGE_KEY = 'daftar_hadir_smpn4pare_v2';

const NAV_ITEMS: Array<{
  key: MenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'daftar-hadir', label: 'Daftar Hadir Guru & Karyawan', icon: ClipboardCheck },
  { key: 'daftar-hari-guru', label: 'Daftar Hari Guru & Pegawai', icon: CalendarCheck },
  { key: 'surat-keterangan-guru', label: 'Surat Keterangan Guru', icon: FileBadge },
  { key: 'surat-tugas-guru', label: 'Surat Tugas Guru', icon: Briefcase },
  { key: 'surat-tugas-siswa', label: 'Surat Tugas Siswa', icon: Users },
  { key: 'surat-keterangan-siswa', label: 'Surat Keterangan Siswa', icon: GraduationCap },
  { key: 'surat-kuasa', label: 'Surat Kuasa', icon: FileSignature },
];

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [usingDefaultCredentials, setUsingDefaultCredentials] = useState(false);

  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [activeMenu, setActiveMenu] = useState<MenuKey>('home');
  const [editMode, setEditMode] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [employeeModal, setEmployeeModal] = useState<{
    open: boolean;
    categoryId: string;
    editing: Employee | null;
  }>({ open: false, categoryId: 'guru-tetap', editing: null });

  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    tab: 'holidays' | 'school';
  }>({ open: false, tab: 'holidays' });

  const skipFirstSave = useRef(true);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setUsingDefaultCredentials(Boolean(d.usingDefaultCredentials));
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.exists && json.data && json.data.schemaVersion === 2) {
            setState({
              ...INITIAL_STATE,
              ...json.data,
              settings: { ...INITIAL_STATE.settings, ...(json.data.settings || {}) },
            });
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!cancelled && raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.schemaVersion === 2) {
            setState({
              ...INITIAL_STATE,
              ...parsed,
              settings: { ...INITIAL_STATE.settings, ...(parsed.settings || {}) },
            });
          }
        }
      } catch {
        // Ignore parse errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }

    const timer = setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      })
        .then(() => {
          setSaveNotice('Tersimpan otomatis');
          setTimeout(() => setSaveNotice(null), 1800);
        })
        .catch(() => {
          // Offline / localStorage only
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [state, authenticated]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthenticated(false);
    setActiveMenu('home');
  };

  const handleManualSave = async () => {
    setSaving(true);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
      await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      setSaveNotice('Berhasil disimpan!');
      setTimeout(() => setSaveNotice(null), 2200);
    } catch {
      setSaveNotice('Tersimpan di browser');
      setTimeout(() => setSaveNotice(null), 2200);
    } finally {
      setSaving(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Memuat aplikasi...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <PinGate
        usingDefaultCredentials={usingDefaultCredentials}
        onSuccess={() => {
          skipFirstSave.current = true;
          setAuthenticated(true);
        }}
      />
    );
  }

  const activeCategoryForModal =
    state.categories.find((c) => c.id === employeeModal.categoryId) || state.categories[0];

  const handleSaveEmployee = (data: Omit<Employee, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => {
        if (cat.id !== employeeModal.categoryId) return cat;
        if (employeeModal.editing) {
          return {
            ...cat,
            employees: cat.employees.map((e) =>
              e.id === employeeModal.editing!.id ? { ...e, ...data } : e,
            ),
          };
        }
        return {
          ...cat,
          employees: [
            ...cat.employees,
            { id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...data },
          ],
        };
      }),
    }));
  };

  const handleDeleteEmployee = (categoryId: string, emp: Employee) => {
    if (!window.confirm(`Hapus "${emp.nama}" dari tabel daftar hadir?`)) return;
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === categoryId
          ? { ...cat, employees: cat.employees.filter((e) => e.id !== emp.id) }
          : cat,
      ),
    }));
  };

  const handleUpdateAttendance = (
    categoryId: string,
    empId: string,
    day: number,
    field: keyof DayAttendance,
    value: string,
  ) => {
    const key = `${categoryId}::${empId}::${state.settings.year}-${state.settings.month}::${day}`;
    setState((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [key]: {
          ...(prev.attendance[key] || {}),
          [field]: value,
        },
      },
    }));
  };

  const handleUpdateRecap = (
    categoryId: string,
    empId: string,
    field: keyof RecapEntry,
    value: string,
  ) => {
    const key = `${categoryId}::${empId}::${state.settings.year}-${state.settings.month}`;
    setState((prev) => ({
      ...prev,
      recap: {
        ...prev.recap,
        [key]: {
          ...(prev.recap[key] || {}),
          [field]: value,
        },
      },
    }));
  };

  const handleAddHoliday = (date: string, description: string) => {
    setState((prev) => {
      const exists = prev.holidays.some((h) => h.date === date);
      if (exists) {
        return {
          ...prev,
          holidays: prev.holidays.map((h) => (h.date === date ? { ...h, description } : h)),
        };
      }
      return {
        ...prev,
        holidays: [...prev.holidays, { id: `hol-${Date.now()}`, date, description }],
      };
    });
  };

  const handleRemoveHoliday = (id: string) => {
    setState((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
  };

  const handleUpdateSettings = (next: AppSettings) => {
    setState((prev) => ({ ...prev, settings: next }));
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs no-print">
        <div className="max-w-[1440px] mx-auto px-4">
          <div className="flex items-center justify-between h-14 gap-3">
            <button
              type="button"
              onClick={() => setActiveMenu('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src="/logo-smpn4pare.jpg"
                alt="Logo SMPN 4 Pare"
                className="w-9 h-9 rounded-full object-contain border border-slate-200 bg-white"
              />
              <div>
                <h1 className="text-sm font-bold text-slate-900 leading-tight">
                  {state.settings.schoolName}
                </h1>
                <p className="text-[11px] font-semibold text-emerald-700 tracking-wide">
                  ADMINISTRASI SEKOLAH
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2">
              {saveNotice && (
                <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {saveNotice}
                </span>
              )}

              {/* Edit Mode Toggle (di sebelah kiri tombol Save) */}
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition cursor-pointer ${
                  editMode
                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
                title="Aktifkan/nonaktifkan mode edit file"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editMode ? 'Edit: ON' : 'Edit'}</span>
              </button>

              {/* Tombol Save (di bagian kanan atas) */}
              <button
                type="button"
                disabled={saving}
                onClick={handleManualSave}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                title="Simpan semua perubahan"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>

          {/* Menu Bar */}
          <nav className="flex items-center gap-1 overflow-x-auto pb-2 pt-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveMenu(item.key)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeMenu === 'home' && <HomeView state={state} onNavigate={setActiveMenu} />}

        {activeMenu === 'daftar-hadir' && (
          <AttendanceModule
            state={state}
            editMode={editMode}
            onChangeMonthYear={(month, year) =>
              setState((prev) => ({ ...prev, settings: { ...prev.settings, month, year } }))
            }
            onAddEmployeeClick={(categoryId) =>
              setEmployeeModal({ open: true, categoryId, editing: null })
            }
            onEditEmployeeClick={(categoryId, emp) =>
              setEmployeeModal({ open: true, categoryId, editing: emp })
            }
            onDeleteEmployee={handleDeleteEmployee}
            onUpdateAttendance={handleUpdateAttendance}
            onUpdateRecap={handleUpdateRecap}
            onOpenSettingsModal={(tab) => setSettingsModal({ open: true, tab })}
          />
        )}

        {activeMenu === 'daftar-hari-guru' && (
          <EventAttendanceModule
            config={state.eventAttendance}
            settings={state.settings}
            editMode={editMode}
            onChange={(next) => setState((prev) => ({ ...prev, eventAttendance: next }))}
          />
        )}

        {activeMenu !== 'home' &&
          activeMenu !== 'daftar-hadir' &&
          activeMenu !== 'daftar-hari-guru' && (
            <LettersModule
              menu={activeMenu}
              settings={state.settings}
              categories={state.categories}
              editMode={editMode}
            />
          )}
      </main>

      {/* Modals */}
      <EmployeeModal
        open={employeeModal.open}
        initial={employeeModal.editing}
        categoryLabel={activeCategoryForModal?.label || ''}
        onClose={() => setEmployeeModal((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveEmployee}
      />

      <SettingsModal
        open={settingsModal.open}
        initialTab={settingsModal.tab}
        settings={state.settings}
        holidays={state.holidays}
        onClose={() => setSettingsModal((prev) => ({ ...prev, open: false }))}
        onUpdateSettings={handleUpdateSettings}
        onAddHoliday={handleAddHoliday}
        onRemoveHoliday={handleRemoveHoliday}
        onResetAll={() => setState(INITIAL_STATE)}
      />
    </div>
  );
}

export default App;
