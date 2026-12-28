import type { PBSCustomDefinitions, PBSUserPreferences } from "@/types/pbsConfig";
import { PBSProjectPlugins } from "./pbsPluginDefinitions";

export interface SyncedProject {
  projectId: string;
  name: string;
  slug: string;
  plugins: PBSProjectPlugins;
  definitions: PBSCustomDefinitions;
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
    method: "POST",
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
  return unwrap(await fetch(`/api/pbs-editor/projects/${projectId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(updates)
  }));
}

export async function deleteSyncedProject(projectId: string): Promise<boolean> {
  const response = await fetch(`/api/pbs-editor/projects/${projectId}`, { method: "DELETE" });
  return response.ok;
}