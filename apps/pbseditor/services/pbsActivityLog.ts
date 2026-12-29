import * as localActivity from "./pbsActivityLogService";
import { fetchSyncedActivity, recordSyncedActivity, removeSyncedActivity } from "./pbsEditorSync";

export interface ActivityEntry {
  pbsType: string;
  file: string;
  entryId: string;
  timestamp: number;
}

function isSynced(isSignedIn: boolean, projectKey: string): boolean {
  return isSignedIn && projectKey !== "local";
}

export async function recordActivity(
  isSignedIn: boolean,
  projectKey: string,
  entry: { pbsType: string; file: string; entryId: string }
): Promise<void> {
  if (isSynced(isSignedIn, projectKey)) {
    await recordSyncedActivity({ projectId: projectKey, ...entry });
    return;
  }

  await localActivity.recordActivity(projectKey, entry);
}

export async function removeActivity(
  isSignedIn: boolean,
  projectKey: string,
  entry: { pbsType: string; file: string; entryId: string }
): Promise<void> {
  if (isSynced(isSignedIn, projectKey)) {
    await removeSyncedActivity({ projectId: projectKey, ...entry });
    return; 
  }

  await localActivity.removeActivity(projectKey, entry.pbsType, entry.file, entry.entryId);
}

export async function listActivity(
  isSignedIn: boolean,
  projectKey: string
): Promise<ActivityEntry[]> {
  if (isSynced(isSignedIn, projectKey)) {
    const synced = await fetchSyncedActivity(projectKey);
    return synced.map(s => ({
      pbsType: s.pbsType,
      file: s.file,
      entryId: s.entryId,
      timestamp: new Date(s.updatedAt).getTime()
    }));
  }

  return localActivity.listActivity(projectKey);
}