import { AppState, StudentDatabaseState, StudentYearGroup } from '../types';

export async function uploadRemoteFile(
  id: string,
  fileName: string,
  fileType: string,
  dataUrl: string,
): Promise<boolean> {
  try {
    const res = await fetch(`/api/files/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, fileType, dataUrl }),
    });
    if (!res.ok) return false;
    const json = await res.json().catch(() => ({}));
    return json.persisted !== 'client-only';
  } catch {
    return false;
  }
}

export async function fetchRemoteFileDataUrl(id: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/files/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const json = await res.json();
    return typeof json?.dataUrl === 'string' && json.dataUrl ? json.dataUrl : null;
  } catch {
    return null;
  }
}

export async function deleteRemoteFile(id: string): Promise<void> {
  try {
    await fetch(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Ignore network errors
  }
}

export async function downloadFileItem(
  id: string,
  fallbackDataUrl: string | undefined,
  fileName: string,
): Promise<boolean> {
  let url = fallbackDataUrl || '';
  if (!url) {
    const remote = await fetchRemoteFileDataUrl(id);
    if (remote) url = remote;
  }
  if (!url) return false;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

const SHARED_STUDENT_DB_FILE_ID = 'student_database_shared_v1';

export async function uploadSharedStudentDatabase(
  db: StudentDatabaseState | undefined,
): Promise<boolean> {
  try {
    if (!db) {
      await fetch(`/api/files/${SHARED_STUDENT_DB_FILE_ID}`, { method: 'DELETE' });
      return true;
    }
    const res = await fetch(`/api/files/${SHARED_STUDENT_DB_FILE_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    if (!res.ok) return false;
    const json = await res.json().catch(() => ({}));
    return json.persisted !== 'client-only';
  } catch {
    return false;
  }
}

export async function fetchSharedStudentDatabase(): Promise<StudentDatabaseState | null> {
  try {
    const res = await fetch(`/api/files/${SHARED_STUDENT_DB_FILE_ID}`);
    if (!res.ok) return null;
    const json = await res.json();
    if (json && Array.isArray(json.students)) {
      return json as StudentDatabaseState;
    }
    return null;
  } catch {
    return null;
  }
}

const SHARED_YEARLY_STUDENTS_FILE_ID = 'yearly_students_shared_v1';

export async function uploadSharedYearlyStudents(
  years: StudentYearGroup[] | undefined,
): Promise<boolean> {
  try {
    if (!years) return true;
    const res = await fetch(`/api/files/${SHARED_YEARLY_STUDENTS_FILE_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(years),
    });
    if (!res.ok) return false;
    const json = await res.json().catch(() => ({}));
    return json.persisted !== 'client-only';
  } catch {
    return false;
  }
}

export async function fetchSharedYearlyStudents(): Promise<StudentYearGroup[] | null> {
  try {
    const res = await fetch(`/api/files/${SHARED_YEARLY_STUDENTS_FILE_ID}`);
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json) ? (json as StudentYearGroup[]) : null;
  } catch {
    return null;
  }
}

/**
 * Strip heavy base64 dataUrl payloads from employeeFiles & archiveFolders before sending
 * /api/state so the state JSON stays small and syncs reliably across all devices.
 */
export function buildSyncableStatePayload(state: AppState): AppState {
  return {
    ...state,
    employeeFiles: (state.employeeFiles || []).map((f) => ({ ...f, dataUrl: '' })),
    archiveFolders: (state.archiveFolders || []).map((folder) => ({
      ...folder,
      files: folder.files.map((f) => ({ ...f, dataUrl: '' })),
    })),
    studentDatabase: state.studentDatabase
      ? {
          ...state.studentDatabase,
          students: state.studentDatabase.students.map((s) => ({ ...s, rawColumns: {} })),
        }
      : undefined,
    letterSamples: state.letterSamples
      ? Object.fromEntries(
          Object.entries(state.letterSamples).map(([k, v]) => [
            k,
            v ? { ...v, dataUrl: '' } : v,
          ]),
        )
      : undefined,
  };
}
