import { AppState } from '../types';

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
  };
}
