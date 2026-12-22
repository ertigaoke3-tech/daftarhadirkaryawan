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
  ChevronDown,
  Send,
  Plane,
  FolderOpen,
  FileSpreadsheet,
  Menu,
  X,
  Archive,
  Award,
  ShieldCheck,
} from 'lucide-react';
import { INITIAL_STATE } from './data/initialData';
import {
  AppSettings,
  AppState,
  ArchiveFileItem,
  ArchiveFolder,
  DayAttendance,
  Employee,
  EmployeeFileItem,
  MenuKey,
  RecapEntry,
} from './types';
import { PinGate } from './components/PinGate';
import { HomeView } from './components/HomeView';
import { AttendanceModule } from './components/AttendanceModule';
import { ArsipModule } from './components/ArsipModule';
import { AdminApprovalModal } from './components/AdminApprovalModal';
import { DataSiswaLengkapModule } from './components/DataSiswaLengkapModule';
import { DataSiswaPertahunModule } from './components/DataSiswaPertahunModule';
import { EventAttendanceModule } from './components/EventAttendanceModule';
import { FileGuruModule } from './components/FileGuruModule';
import { PiketTuModule } from './components/PiketTuModule';
import { LettersModule } from './components/LettersModule';
import { EmployeeModal } from './components/EmployeeModal';
import { SettingsModal } from './components/SettingsModal';
import { sortEmployeesByGolongan } from './utils/rankSort';
import { loadStateFromIndexedDb, saveStateToIndexedDb } from './utils/indexedDbStorage';
import {
  buildSyncableStatePayload,
  deleteRemoteFile,
  fetchSharedStudentDatabase,
  fetchSharedYearlyStudents,
  uploadRemoteFile,
  uploadSharedStudentDatabase,
  uploadSharedYearlyStudents,
} from './utils/fileSync';
import { captureCurrentArchiveSnapshot, estimateDataUrlBytes } from './utils/archiveRegistry';

const LOCAL_STORAGE_KEY = 'daftar_hadir_smpn4pare_v3';

const GURU_MENU_ITEMS: Array<{
  key: MenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'daftar-hadir', label: 'Daftar Hadir Guru & Karyawan', icon: ClipboardCheck },
  { key: 'daftar-hari-guru', label: 'Daftar Hadir Guru & Pegawai', icon: CalendarCheck },
  { key: 'surat-keterangan-guru', label: 'Surat Keterangan Guru & Karyawan', icon: FileBadge },
  { key: 'surat-pengantar', label: 'Surat Pengantar', icon: Send },
  { key: 'sppd', label: 'SPPD', icon: Plane },
  { key: 'surat-tugas-guru', label: 'Surat Tugas Guru & Karyawan', icon: Briefcase },
  { key: 'surat-kuasa', label: 'Surat Kuasa Guru & Karyawan', icon: FileSignature },
  { key: 'sk-kepala-sekolah', label: 'Surat Keputusan Kepala Sekolah', icon: FileBadge },
  { key: 'file-guru', label: 'FILE Guru & Karyawan', icon: FolderOpen },
  { key: 'jadwal-piket-tu', label: 'Jadwal Piket TU', icon: CalendarCheck },
];

const SISWA_MENU_ITEMS: Array<{
  key: MenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'data-siswa-lengkap', label: 'DATA SISWA LENGKAP', icon: FileSpreadsheet },
  { key: 'data-siswa-pertahun', label: 'DATA SISWA PERTAHUN', icon: CalendarCheck },
  { key: 'surat-tugas-siswa', label: 'Surat Tugas Siswa', icon: Users },
  { key: 'surat-keterangan-siswa', label: 'Surat Keterangan Siswa', icon: GraduationCap },
  { key: 'surat-rekomendasi-siswa', label: 'Surat Rekomendasi Sekolah', icon: FileBadge },
  { key: 'surat-keterangan-pip', label: 'Surat Keterangan PIP', icon: FileBadge },
  { key: 'surat-kuasa-pip', label: 'Surat Kuasa PIP', icon: FileSignature },
];

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'client' | null>(null);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [pendingClientsCount, setPendingClientsCount] = useState(0);
  const [onlineClientsCount, setOnlineClientsCount] = useState(0);

  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [activeMenu, setActiveMenu] = useState<MenuKey>('home');
  const [openDropdown, setOpenDropdown] = useState<'guru' | 'siswa' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'guru' | 'siswa' | null>('guru');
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
  const skipRemoteSyncSave = useRef(false);
  const lastUpdatedAtRef = useRef<number>(0);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setUserRole(d.role || null);
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!authenticated || userRole !== 'client') return;
    const pingStatus = () => {
      fetch('/api/auth/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && !d.authenticated) {
            setAuthenticated(false);
            setUserRole(null);
          }
        })
        .catch(() => {});
    };
    const interval = setInterval(pingStatus, 30000);
    window.addEventListener('focus', pingStatus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', pingStatus);
    };
  }, [authenticated, userRole]);

  useEffect(() => {
    if (!authenticated || userRole !== 'client') return;
    const pingStatus = () => {
      fetch('/api/auth/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && !d.authenticated) {
            setAuthenticated(false);
            setUserRole(null);
          }
        })
        .catch(() => {});
    };
    const interval = setInterval(pingStatus, 30000);
    window.addEventListener('focus', pingStatus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', pingStatus);
    };
  }, [authenticated, userRole]);

  useEffect(() => {
    if (!authenticated || userRole !== 'admin') return;
    const fetchClientsSummary = () => {
      fetch('/api/auth/clients')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.clients) {
            setPendingClientsCount(
              d.clients.filter((c: { status: string }) => c.status === 'pending').length,
            );
            setOnlineClientsCount(
              d.clients.filter((c: { online?: boolean }) => Boolean(c.online)).length,
            );
          }
        })
        .catch(() => {});
    };
    fetchClientsSummary();
    const interval = setInterval(fetchClientsSummary, 15000);
    window.addEventListener('focus', fetchClientsSummary);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', fetchClientsSummary);
    };
  }, [authenticated, userRole]);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.exists && json.data && json.data.schemaVersion === 3) {
            lastUpdatedAtRef.current = json.data.updatedAt || 0;
            skipRemoteSyncSave.current = true;
            const [sharedDb, sharedYearly] = await Promise.all([
              fetchSharedStudentDatabase(),
              fetchSharedYearlyStudents(),
            ]);
            if (!cancelled) {
              setState({
                ...INITIAL_STATE,
                ...json.data,
                studentDatabase:
                  sharedDb || json.data.studentDatabase || INITIAL_STATE.studentDatabase,
                yearlyStudents:
                  sharedYearly || json.data.yearlyStudents || INITIAL_STATE.yearlyStudents,
                piketTu: json.data.piketTu || INITIAL_STATE.piketTu,
                settings: { ...INITIAL_STATE.settings, ...(json.data.settings || {}) },
              });
            }
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }
      try {
        const idbState = await loadStateFromIndexedDb();
        if (!cancelled && idbState && idbState.schemaVersion === 3) {
          setState({
            ...INITIAL_STATE,
            ...idbState,
            settings: { ...INITIAL_STATE.settings, ...(idbState.settings || {}) },
          });
          return;
        }
      } catch {
        // Fallback to localStorage
      }
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!cancelled && raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.schemaVersion === 3) {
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

  const persistState = async (targetState: AppState, noticeText = 'Tersimpan otomatis') => {
    const stamped: AppState = { ...targetState, updatedAt: Date.now() };
    lastUpdatedAtRef.current = stamped.updatedAt!;
    await saveStateToIndexedDb(stamped);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(buildSyncableStatePayload(stamped)));
    } catch {
      // Ignore localStorage 5MB quota errors; IndexedDB stores large files
    }
    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSyncableStatePayload(stamped)),
      });
      if (!res.ok) {
        setSaveNotice('Tersimpan lokal (gagal sinkron server)');
        setTimeout(() => setSaveNotice(null), 2600);
        return;
      }
      const resJson = await res.json().catch(() => ({}));
      if (resJson.persisted === 'client-only') {
        setSaveNotice('Tersimpan lokal (KV server belum aktif)');
        setTimeout(() => setSaveNotice(null), 2600);
        return;
      }
    } catch {
      setSaveNotice('Tersimpan lokal (offline)');
      setTimeout(() => setSaveNotice(null), 2600);
      return;
    }
    setSaveNotice(noticeText);
    setTimeout(() => setSaveNotice(null), 2200);
  };

  // Cross-device automatic sync on window focus, visibility change, & every 5 seconds
  useEffect(() => {
    if (!authenticated) return;
    const syncFromRemote = async () => {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const json = await res.json();
        if (
          json.exists &&
          json.data &&
          json.data.schemaVersion === 3 &&
          typeof json.data.updatedAt === 'number' &&
          json.data.updatedAt > lastUpdatedAtRef.current
        ) {
          lastUpdatedAtRef.current = json.data.updatedAt;
          skipRemoteSyncSave.current = true;
          const [sharedDb, sharedYearly] = await Promise.all([
            fetchSharedStudentDatabase(),
            fetchSharedYearlyStudents(),
          ]);
          setState({
            ...INITIAL_STATE,
            ...json.data,
            studentDatabase: sharedDb || json.data.studentDatabase,
            yearlyStudents: sharedYearly || json.data.yearlyStudents,
            settings: { ...INITIAL_STATE.settings, ...(json.data.settings || {}) },
          });
        }
      } catch {
        // Ignore background sync errors
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncFromRemote();
      }
    };

    const interval = setInterval(syncFromRemote, 5000);
    window.addEventListener('focus', syncFromRemote);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncFromRemote);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    if (skipRemoteSyncSave.current) {
      skipRemoteSyncSave.current = false;
      saveStateToIndexedDb(state);
      return;
    }
    const stamped: AppState = { ...state, updatedAt: Date.now() };
    lastUpdatedAtRef.current = stamped.updatedAt!;
    saveStateToIndexedDb(stamped);
    const syncable = buildSyncableStatePayload(stamped);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(syncable));
    } catch {
      // Ignore storage quota errors
    }

    const timer = setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(syncable),
      })
        .then(() => {
          setSaveNotice('Tersimpan otomatis');
          setTimeout(() => setSaveNotice(null), 1800);
        })
        .catch(() => {
          setSaveNotice('Tersimpan di browser');
          setTimeout(() => setSaveNotice(null), 1800);
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [state, authenticated]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthenticated(false);
    setUserRole(null);
    setActiveMenu('home');
  };

  const handleManualSave = async () => {
    setSaving(true);
    try {
      const snapshot = await captureCurrentArchiveSnapshot();
      let nextState = state;
      let notice = 'Berhasil disimpan!';

      if (snapshot) {
        const archiveFile: ArchiveFileItem = {
          id: `arsip-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: snapshot.fileName,
          fileType: snapshot.fileType,
          fileSize: estimateDataUrlBytes(snapshot.dataUrl),
          uploadedAt: new Date().toLocaleString('id-ID'),
          dataUrl: snapshot.dataUrl,
        };
        await uploadRemoteFile(
          archiveFile.id,
          archiveFile.fileName,
          archiveFile.fileType,
          archiveFile.dataUrl,
        );

        const existingFolders = state.archiveFolders || [];
        const folderIdx = existingFolders.findIndex(
          (f) => f.name.toLowerCase() === snapshot.folderName.toLowerCase(),
        );
        let nextFolders: ArchiveFolder[];
        if (folderIdx >= 0) {
          const updatedFolder: ArchiveFolder = {
            ...existingFolders[folderIdx],
            files: [archiveFile, ...existingFolders[folderIdx].files].slice(0, 30),
          };
          nextFolders = [
            updatedFolder,
            ...existingFolders.filter((_, i) => i !== folderIdx),
          ];
        } else {
          const newFolder: ArchiveFolder = {
            id: `arsip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: snapshot.folderName,
            createdAt: new Date().toLocaleDateString('id-ID'),
            files: [archiveFile],
          };
          nextFolders = [newFolder, ...existingFolders];
        }
        nextState = { ...state, archiveFolders: nextFolders };
        setState(nextState);
        notice = `Tersimpan & masuk ke Arsip "${snapshot.folderName}"!`;
      }

      await persistState(nextState, notice);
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
        onSuccess={(role) => {
          skipFirstSave.current = true;
          setUserRole(role || 'admin');
          setAuthenticated(true);
        }}
      />
    );
  }

  const activeCategoryForModal =
    state.categories.find((c) => c.id === employeeModal.categoryId) || state.categories[0];

  const handleSaveEmployee = (data: Omit<Employee, 'id'>, position?: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => {
        if (cat.id !== employeeModal.categoryId) return cat;
        if (employeeModal.editing) {
          const oldIdx = cat.employees.findIndex((e) => e.id === employeeModal.editing!.id);
          const rest = cat.employees.filter((e) => e.id !== employeeModal.editing!.id);
          const updatedItem: Employee = { ...employeeModal.editing, ...data };
          const insertIdx = Math.max(
            0,
            Math.min(rest.length, (position ?? (oldIdx >= 0 ? oldIdx + 1 : rest.length + 1)) - 1),
          );
          const nextList = [...rest];
          nextList.splice(insertIdx, 0, updatedItem);
          return { ...cat, employees: nextList };
        }
        const newItem: Employee = {
          id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...data,
        };
        const insertIdx = Math.max(
          0,
          Math.min(cat.employees.length, (position ?? cat.employees.length + 1) - 1),
        );
        const nextList = [...cat.employees];
        nextList.splice(insertIdx, 0, newItem);
        return { ...cat, employees: nextList };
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

  const handleAddEmployeeFiles = (
    items: EmployeeFileItem[],
    options?: { isKp?: boolean; newGolongan?: string },
  ) => {
    if (items.length === 0) return;
    setState((prev) => {
      let nextCategories = prev.categories;
      const targetKey = items[0].employeeKey;
      if (options?.isKp) {
        nextCategories = prev.categories.map((cat) => {
          const updated = cat.employees.map((emp) => {
            if (
              options.newGolongan &&
              emp.nama.trim().toLowerCase() === targetKey
            ) {
              return { ...emp, golongan: options.newGolongan };
            }
            return emp;
          });
          return {
            ...cat,
            employees: sortEmployeesByGolongan(updated),
          };
        });
      }
      const nextState: AppState = {
        ...prev,
        categories: nextCategories,
        employeeFiles: [...items, ...(prev.employeeFiles || [])],
      };
      void persistState(nextState, `${items.length} file otomatis tersimpan!`);
      return nextState;
    });
  };

  const handleDeleteEmployeeFile = (id: string) => {
    void deleteRemoteFile(id);
    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        employeeFiles: (prev.employeeFiles || []).filter((f) => f.id !== id),
      };
      void persistState(nextState, 'Perubahan tersimpan!');
      return nextState;
    });
  };

  const visibleGuruMenuItems =
    userRole === 'client'
      ? GURU_MENU_ITEMS.filter((i) =>
          ['daftar-hadir', 'daftar-hari-guru', 'file-guru', 'jadwal-piket-tu'].includes(i.key),
        )
      : GURU_MENU_ITEMS;
  const visibleSiswaMenuItems =
    userRole === 'client'
      ? SISWA_MENU_ITEMS.filter((i) =>
          ['data-siswa-lengkap', 'data-siswa-pertahun'].includes(i.key),
        )
      : SISWA_MENU_ITEMS;

  const isGuruActive = visibleGuruMenuItems.some((i) => i.key === activeMenu);
  const isSiswaActive = visibleSiswaMenuItems.some((i) => i.key === activeMenu);

  const navigateTo = (key: MenuKey) => {
    setActiveMenu(key);
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col print:bg-white print:min-h-0">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs no-print">
        <div ref={navRef} className="max-w-[1440px] mx-auto px-4">
          <div className="flex items-center justify-between h-14 gap-3">
            <button
              type="button"
              onClick={() => navigateTo('home')}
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

            {/* Primary Navigation: Home, 1. DATA GURU & PEGAWAI, 2. DATA SISWA */}
            <nav className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeMenu === 'home'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'guru' ? null : 'guru')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isGuruActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>DATA GURU &amp; PEGAWAI</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {openDropdown === 'guru' && (
                  <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                    {visibleGuruMenuItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeMenu === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigateTo(item.key)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0 text-emerald-700" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                    {userRole !== 'client' && (
                      <a
                        href="https://kinerja-auto-approve-production.up.railway.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpenDropdown(null)}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border-t border-slate-100"
                      >
                        <Award className="w-4 h-4 shrink-0 text-emerald-700" />
                        <span>Kinerja</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'siswa' ? null : 'siswa')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isSiswaActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>DATA SISWA</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {openDropdown === 'siswa' && (
                  <div className="absolute left-0 mt-1.5 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                    {visibleSiswaMenuItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeMenu === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigateTo(item.key)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0 text-emerald-700" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {userRole !== 'client' && (
                <button
                  type="button"
                  onClick={() => navigateTo('arsip')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    activeMenu === 'arsip'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Archive className="w-4 h-4" />
                  <span>ARSIP</span>
                </button>
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {saveNotice && (
                <span className="hidden lg:inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {saveNotice}
                </span>
              )}

              {userRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => setApprovalOpen(true)}
                  className="relative px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 flex items-center gap-1 transition cursor-pointer"
                  title="Persetujuan akun client"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Akun Client</span>
                  {onlineClientsCount > 0 && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.2 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-[10px] font-bold"
                      title={`${onlineClientsCount} client sedang online`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {onlineClientsCount}
                    </span>
                  )}
                  {pendingClientsCount > 0 && (
                    <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[10px] font-bold">
                      {pendingClientsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1 transition cursor-pointer ${
                  editMode
                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
                title="Aktifkan/nonaktifkan mode edit file"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{editMode ? 'Edit: ON' : 'Edit'}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleManualSave}
                className="px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg flex items-center gap-1 shadow-xs transition cursor-pointer"
                title="Simpan semua perubahan"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? '...' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                aria-label="Toggle menu navigasi"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Smooth Mobile Accordion Navigation */}
          <div
            className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
              mobileMenuOpen ? 'max-h-[75vh] opacity-100 pb-3 pt-1' : 'max-h-0 opacity-0'
            }`}
          >
            <div className="space-y-2 border-t border-slate-100 pt-2 overflow-y-auto max-h-[70vh]">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                  activeMenu === 'home'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>

              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === 'guru' ? null : 'guru')}
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-800 bg-slate-50 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-700" />
                    DATA GURU &amp; PEGAWAI
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      mobileSection === 'guru' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`transition-all duration-200 ease-in-out overflow-hidden ${
                    mobileSection === 'guru' ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="divide-y divide-slate-100">
                    {visibleGuruMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigateTo(item.key)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 ${
                            activeMenu === item.key
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                    {userRole !== 'client' && (
                      <a
                        href="https://kinerja-auto-approve-production.up.railway.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMobileMenuOpen(false)}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>Kinerja</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === 'siswa' ? null : 'siswa')}
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-800 bg-slate-50 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-700" />
                    DATA SISWA
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      mobileSection === 'siswa' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`transition-all duration-200 ease-in-out overflow-hidden ${
                    mobileSection === 'siswa' ? 'max-h-72 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="divide-y divide-slate-100">
                    {visibleSiswaMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigateTo(item.key)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center gap-2.5 ${
                            activeMenu === item.key
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {userRole !== 'client' && (
                <button
                  type="button"
                  onClick={() => navigateTo('arsip')}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                    activeMenu === 'arsip'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Archive className="w-4 h-4" />
                  <span>ARSIP</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeMenu === 'home' && <HomeView state={state} onNavigate={navigateTo} />}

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

        {activeMenu === 'file-guru' && (
          <FileGuruModule
            categories={state.categories}
            eventEmployees={state.eventAttendance.employees}
            files={state.employeeFiles || []}
            editMode={editMode}
            onAddFiles={handleAddEmployeeFiles}
            onDeleteFile={handleDeleteEmployeeFile}
          />
        )}

        {activeMenu === 'jadwal-piket-tu' && (
          <PiketTuModule
            config={state.piketTu || INITIAL_STATE.piketTu!}
            settings={state.settings}
            editMode={editMode}
            onChange={(next) => setState((prev) => ({ ...prev, piketTu: next }))}
          />
        )}

        {activeMenu === 'data-siswa-lengkap' && (
          <DataSiswaLengkapModule
            database={state.studentDatabase}
            settings={state.settings}
            editMode={editMode}
            onUpdateDatabase={(next) => {
              skipRemoteSyncSave.current = true;
              setState((prev) => {
                const nextState = { ...prev, studentDatabase: next };
                void (async () => {
                  await uploadSharedStudentDatabase(next);
                  await persistState(
                    nextState,
                    'Data siswa tersimpan & sinkron ke semua device!',
                  );
                })();
                return nextState;
              });
            }}
          />
        )}

        {activeMenu === 'data-siswa-pertahun' && (
          <DataSiswaPertahunModule
            years={state.yearlyStudents || []}
            settings={state.settings}
            editMode={editMode}
            onChangeYears={(next) => {
              skipRemoteSyncSave.current = true;
              setState((prev) => {
                const nextState = { ...prev, yearlyStudents: next };
                void (async () => {
                  await uploadSharedYearlyStudents(next);
                  await persistState(
                    nextState,
                    'Data tahunan tersimpan & sinkron ke semua device!',
                  );
                })();
                return nextState;
              });
            }}
          />
        )}

        {activeMenu === 'arsip' && (
          <ArsipModule
            folders={state.archiveFolders || []}
            editMode={editMode}
            onChangeFolders={(next, notice) =>
              setState((prev) => {
                const nextState = { ...prev, archiveFolders: next };
                void persistState(nextState, notice || 'Arsip otomatis tersimpan!');
                return nextState;
              })
            }
          />
        )}

        {activeMenu !== 'home' &&
          activeMenu !== 'daftar-hadir' &&
          activeMenu !== 'daftar-hari-guru' &&
          activeMenu !== 'file-guru' &&
          activeMenu !== 'jadwal-piket-tu' &&
          activeMenu !== 'data-siswa-lengkap' &&
          activeMenu !== 'data-siswa-pertahun' &&
          activeMenu !== 'arsip' && (
            <LettersModule
              menu={activeMenu}
              settings={state.settings}
              categories={state.categories}
              studentDatabase={state.studentDatabase}
              letterSamples={state.letterSamples}
              editMode={editMode}
              onUpdateSettings={handleUpdateSettings}
              onSaveLetterSample={(targetMenu, sample) =>
                setState((prev) => {
                  const nextSamples = { ...(prev.letterSamples || {}) };
                  if (sample) nextSamples[targetMenu] = sample;
                  else delete nextSamples[targetMenu];
                  const nextState = { ...prev, letterSamples: nextSamples };
                  void persistState(nextState, 'Contoh surat tersimpan & sinkron ke semua device!');
                  return nextState;
                })
              }
            />
          )}
      </main>

      <EmployeeModal
        open={employeeModal.open}
        initial={employeeModal.editing}
        categoryLabel={activeCategoryForModal?.label || ''}
        totalCount={activeCategoryForModal?.employees.length || 0}
        initialPosition={
          employeeModal.editing && activeCategoryForModal
            ? activeCategoryForModal.employees.findIndex(
                (e) => e.id === employeeModal.editing!.id,
              ) + 1
            : undefined
        }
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

      <AdminApprovalModal
        open={approvalOpen}
        onClose={() => setApprovalOpen(false)}
        onPendingCountChange={setPendingClientsCount}
      />
    </div>
  );
}

export default App;
