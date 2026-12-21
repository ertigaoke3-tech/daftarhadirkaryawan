export interface ArchiveSnapshot {
  folderName: string;
  fileName: string;
  fileType: string;
  dataUrl: string;
}

type ArchiveGenerator = () => Promise<ArchiveSnapshot | null>;

let currentGenerator: ArchiveGenerator | null = null;

export function setArchiveSnapshotGenerator(fn: ArchiveGenerator | null): void {
  currentGenerator = fn;
}

export async function captureCurrentArchiveSnapshot(): Promise<ArchiveSnapshot | null> {
  if (!currentGenerator) return null;
  try {
    return await currentGenerator();
  } catch {
    return null;
  }
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}
