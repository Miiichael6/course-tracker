const DATABASE = "pirate-course-tracker-thumbnails";
const STORE = "thumbnails";
const COVERS = "covers";
const VERSION = 2;

let database: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      for (const name of [STORE, COVERS]) {
        if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}

function keyOf(courseId: string, lectureId: string): string {
  return `${courseId}:${lectureId}`;
}

/** Every stored thumbnail of a course by lecture id; empty if IndexedDB is unavailable. */
export async function loadCourseThumbnails(courseId: string): Promise<Map<string, Blob>> {
  try {
    const db = await openDatabase();
    const prefix = keyOf(courseId, "");
    const range = IDBKeyRange.bound(prefix, prefix + "￿");
    const store = db.transaction(STORE, "readonly").objectStore(STORE);
    const [keys, blobs] = await Promise.all([request(store.getAllKeys(range)), request(store.getAll(range))]);
    return new Map(keys.map((key, index) => [String(key).slice(prefix.length), blobs[index] as Blob]));
  } catch {
    return new Map();
  }
}

/** One lecture's stored thumbnail, or null when it was never captured (or IndexedDB is unavailable). */
export async function loadThumbnail(courseId: string, lectureId: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    const blob = await request(db.transaction(STORE, "readonly").objectStore(STORE).get(keyOf(courseId, lectureId)));
    return (blob as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Stores a thumbnail; failures are ignored (it is captured again next time). */
export async function saveThumbnail(courseId: string, lectureId: string, blob: Blob): Promise<void> {
  try {
    const db = await openDatabase();
    await request(db.transaction(STORE, "readwrite").objectStore(STORE).put(blob, keyOf(courseId, lectureId)));
  } catch {
    // Not cached: only this session keeps it.
  }
}

/** Automatic cover frame of a course and the video it was taken from. */
export interface CachedCover {
  video: string;
  blob: Blob;
}

export async function loadCover(courseId: string): Promise<CachedCover | null> {
  try {
    const db = await openDatabase();
    const cover = await request(db.transaction(COVERS, "readonly").objectStore(COVERS).get(courseId));
    return (cover as CachedCover | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Stores a cover frame; failures are ignored (it is captured again next time). */
export async function saveCover(courseId: string, cover: CachedCover): Promise<void> {
  try {
    const db = await openDatabase();
    await request(db.transaction(COVERS, "readwrite").objectStore(COVERS).put(cover, courseId));
  } catch {
    // Not cached: only this session keeps it.
  }
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
