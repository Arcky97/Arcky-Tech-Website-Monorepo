import { openPBSDatabase } from "./pbsDatabase";
import { ToastError } from "@/lib/ToastError";

const ACTIVITY_STORE = "activityLog";
const MAX_ENTRIES_PER_PROJECT = 15;

export interface ActivityLogEntry {
  projectKey: string;
  pbsType: string;
  file: string;
  entryId: string;
  timestamp: number;
}

function buildKey(entry: Pick<ActivityLogEntry, "projectKey" | "pbsType" | "file" | "entryId">): string {
  return `${entry.projectKey}:${entry.pbsType}:${entry.file}:${entry.entryId}`;
}

export async function recordActivity(
  projectKey: string,
  entry: Omit<ActivityLogEntry, "projectKey" | "timestamp">
): Promise<void> {
  const db = await openPBSDatabase();
  const fullEntry: ActivityLogEntry = { ...entry, projectKey, timestamp: Date.now() };

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(ACTIVITY_STORE, "readwrite");
    transaction.objectStore(ACTIVITY_STORE).put(fullEntry, buildKey(fullEntry));

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new ToastError("Failed to record activity."));
  });

  await pruneActivity(projectKey);
}

export async function removeActivity(
  projectKey: string,
  pbsType: string,
  file: string,
  entryId: string 
): Promise<void> {
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(ACTIVITY_STORE, "readwrite");
    transaction.objectStore(ACTIVITY_STORE).delete(buildKey({
      projectKey, pbsType, file, entryId
    }));

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new ToastError("Failed to update activity log."));
  });
}

export async function listActivity(
  projectKey: string,
  limit = MAX_ENTRIES_PER_PROJECT
): Promise<ActivityLogEntry[]> {
  const db = await openPBSDatabase();

  const all = await new Promise<ActivityLogEntry[]>((resolve, reject) => {
    const transaction = db.transaction(ACTIVITY_STORE, "readonly");
    const request = transaction.objectStore(ACTIVITY_STORE).getAll();

    request.onsuccess = () => resolve(request.result as ActivityLogEntry[]);
    request.onerror = () => reject(request.error ?? new ToastError("Failed to load activity log."));
  });

  return all 
    .filter(entry => entry.projectKey === projectKey)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);
}

export async function clearActivity(projectKey: string): Promise<void> {
  const entries = await listActivity(projectKey, Number.MAX_SAFE_INTEGER);
  if (entries.length === 0) return;

  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(ACTIVITY_STORE, "readwrite");
    const store = transaction.objectStore(ACTIVITY_STORE);

    for (const entry of entries) {
      store.delete(buildKey(entry));
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new ToastError("Faield to clear activity log."));
  });
}

async function pruneActivity(projectKey: string): Promise<void> {
  const entries = await listActivity(projectKey, Number.MAX_SAFE_INTEGER);
  if (entries.length <= MAX_ENTRIES_PER_PROJECT) return;

  const excess = entries.slice(MAX_ENTRIES_PER_PROJECT);
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(ACTIVITY_STORE, "readwrite");
    const store = transaction.objectStore(ACTIVITY_STORE);

    for (const entry of excess) {
      store.delete(buildKey(entry));
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new ToastError("Failed to prune activity log."));
  });
}