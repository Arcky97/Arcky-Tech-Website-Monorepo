import type { PBSCustomDefinitions, PBSUserPreferences } from "@/types/pbsConfig";
import { PBSProjectPlugins } from "./pbsPluginDefinitions";
import { ToastError } from "@/lib/ToastError";

export interface SyncedProject {
  projectId: string;
  name: string;
  slug: string;
  plugins: PBSProjectPlugins;
  definitions: PBSCustomDefinitions;
}

export interface SyncedActivityEntry {
  projectId: string;
  pbsType: string;
  file: string;
  entryId: string;
  updatedAt: string;
}

async function unwrap<T>(response: Response): Promise<T | null> {
  if (!response.ok) return null;

  try {
    const body = await response.json() as { data?: T };
    return body.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchSyncedPreferences(): Promise<Partial<PBSUserPreferences> | null> {
  return unwrap(await fetch("/api/pbs-editor/preferences", {
    cache: "no-store"
  }));
}

export async function updateSyncedPreferences(
  updates: Partial<PBSUserPreferences>
): Promise<Partial<PBSUserPreferences> | null> {
  return unwrap(await fetch("/api/pbs-editor/preferences", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(updates)
  }));
}
export async function fetchSyncedProjects(): Promise<SyncedProject[]> {
  return (await unwrap<SyncedProject[]>(await fetch("/api/pbs-editor/projects", {
    cache: "no-store"
  }))) ?? [];
}

export async function createSyncedProject(
  name: string,
  initial?: { plugins?: PBSProjectPlugins; definitions?: PBSCustomDefinitions }
): Promise<SyncedProject | null> {
  return unwrap(await fetch("/api/pbs-editor/projects", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, ...initial })
  }));
}

export async function updateSyncedProject(
  projectId: string,
  updates: { name?: string; plugins?: PBSProjectPlugins; definitions?: PBSCustomDefinitions }
): Promise<SyncedProject | null> {
  const project = await unwrap<SyncedProject>(await fetch(`/api/pbs-editor/projects/${projectId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(updates)
  }));
  if (!project) throw new ToastError("Failed to save the project.");
  return project;
}

export async function deleteSyncedProject(
  projectId: string
): Promise<boolean> {
  const response = await fetch(`/api/pbs-editor/projects/${projectId}`, { method: "DELETE" });
  return response.ok;
}

export async function fetchSyncedActivity(
  projectId: string
): Promise<SyncedActivityEntry[]> {
  const projects = await unwrap<SyncedActivityEntry[]>(
    await fetch(`/api/pbs-editor/activity?projectId=${encodeURIComponent(projectId)}`, { 
      cache: "no-store" 
    }
  ));
  if (!projects) throw new ToastError("Failed to load your pojects.");
  return projects;
} 

export async function recordSyncedActivity(
  entry: { projectId: string, pbsType: string; file: string; entryId: string}
): Promise<void> {
  await fetch("/api/pbs-editor/activity", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(entry)
  });
}

export async function removeSyncedActivity(
  entry: { projectId: string, pbsType: string; file: string; entryId: string }
): Promise<void> {
  const params = new URLSearchParams(entry);
  await fetch (`/api/pbs-editor/activity?${params.toString()}`, {
    method: "DELETE"
  });
}