import type {OfflineTrackRecord, Track} from '../types/music';

const DB_NAME = 'SonicTubeOfflineDB';
const DB_VERSION = 1;
const STORE_NAME = 'offlineTracks';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {keyPath: 'id'});
        store.createIndex('savedAt', 'savedAt', {unique: false});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function saveOfflineTrack(record: OfflineTrackRecord): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save offline track.'));
    };
  });
}

export async function saveTrackMetadataOffline(track: Track): Promise<OfflineTrackRecord> {
  const existing = await getOfflineTrack(track.id);
  const record: OfflineTrackRecord = {
    id: track.id,
    track: {
      ...track,
      savedAt: Date.now(),
      hasOfflineMedia: Boolean(existing?.blob),
      fileSizeBytes: existing?.fileSizeBytes ?? 0,
    },
    blob: existing?.blob,
    mimeType: existing?.mimeType,
    fileName: existing?.fileName,
    fileSizeBytes: existing?.fileSizeBytes ?? 0,
    savedAt: Date.now(),
  };
  await saveOfflineTrack(record);
  return record;
}

export async function attachLocalFileToTrack(trackId: string, file: File): Promise<OfflineTrackRecord | null> {
  const existing = await getOfflineTrack(trackId);
  if (!existing) return null;
  const updated: OfflineTrackRecord = {
    ...existing,
    blob: file,
    mimeType: file.type || 'audio/mpeg',
    fileName: file.name,
    fileSizeBytes: file.size,
    savedAt: Date.now(),
    track: {
      ...existing.track,
      source: 'local',
      mimeType: file.type || 'audio/mpeg',
      isVideo: file.type.startsWith('video/'),
      hasOfflineMedia: true,
      fileSizeBytes: file.size,
      savedAt: Date.now(),
    },
  };
  await saveOfflineTrack(updated);
  return updated;
}

export async function importNewLocalMedia(file: File, durationSeconds: number, durationLabel: string): Promise<OfflineTrackRecord> {
  const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Local Track';
  const parts = baseName.split(/\s+[-–]\s+/);
  const artist = parts.length >= 2 ? parts[0].trim() : 'Local Library';
  const title = parts.length >= 2 ? parts.slice(1).join(' - ').trim() : baseName;
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const track: Track = {
    id,
    title,
    artist,
    channelTitle: 'Device Storage',
    durationSeconds: durationSeconds > 0 ? Math.round(durationSeconds) : 0,
    durationLabel: durationSeconds > 0 ? durationLabel : 'Local',
    thumbnail: null,
    proceduralCover: {
      from: '#1B1413',
      via: '#2D1A16',
      to: '#0D0D10',
      accent: '#FF5232',
      motif: file.type.startsWith('video/') ? 'grid' : 'vinyl',
    },
    viewsLabel: file.type.startsWith('video/') ? 'Offline MP4' : 'Offline Audio',
    publishedLabel: 'Saved locally',
    genre: 'trending',
    source: 'local',
    isVideo: file.type.startsWith('video/'),
    mimeType: file.type || 'audio/mpeg',
    hasOfflineMedia: true,
    fileSizeBytes: file.size,
    savedAt: Date.now(),
  };

  const record: OfflineTrackRecord = {
    id,
    track,
    blob: file,
    mimeType: file.type || 'audio/mpeg',
    fileName: file.name,
    fileSizeBytes: file.size,
    savedAt: Date.now(),
  };
  await saveOfflineTrack(record);
  return record;
}

export async function getOfflineTrack(id: string): Promise<OfflineTrackRecord | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as OfflineTrackRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to load offline track.'));
    };
  });
}

export async function getAllOfflineTracks(): Promise<OfflineTrackRecord[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      db.close();
      const items = (req.result as OfflineTrackRecord[]) ?? [];
      items.sort((a, b) => b.savedAt - a.savedAt);
      resolve(items);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read offline library.'));
    };
  });
}

export async function deleteOfflineTrack(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete offline track.'));
    };
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
