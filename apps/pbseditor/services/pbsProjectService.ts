import { ToastPayload } from "@/types/toasts.type";
import { openPBSDatabase } from "./pbsDatabase";
import { DetectedPBSPlugins, validatePBSProjectFolder } from "./pbsProjectValidation";
import { ToastError } from "@/lib/ToastError";

const PROJECT_STORE = "projects";
const LOCAL_PROJECT_KEY = "local";

export interface SelectedPBSProject {
  handle: FileSystemDirectoryHandle;
  plugins: DetectedPBSPlugins;
  toasts: ToastPayload[];
}

export async function selectProjectFolder(
  language: string,
  projectKey: string = LOCAL_PROJECT_KEY
): Promise<SelectedPBSProject> {
  if (!window.isSecureContext) {
    throw new ToastError(
      "Folder access requires a secure context (HTTPS or localhost)."
    );
  }

  if (!("showDirectoryPicker" in window)) {
    throw new ToastError(
      "Folder access is not supported in this browser."
    );
  }

  const handle = await window.showDirectoryPicker({
    mode: "readwrite",
  });

  const hasPermission = await requestFolderPermission(handle);

  if (!hasPermission) {
    throw new ToastError(
      "Read and write permission is required to access this project."
    );
  }

  const PBSProject = await validatePBSProjectFolder(handle, language);

  await saveDirectoryHandle(handle, projectKey);

  return { handle, plugins: PBSProject.plugins, toasts: PBSProject.toasts };
}

export async function saveDirectoryHandle(
  handle: FileSystemDirectoryHandle,
  projectKey: string
): Promise<void> {
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PROJECT_STORE, "readwrite");

    transaction.objectStore(PROJECT_STORE).put(
      handle,
      projectKey
    );

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => 
      reject(transaction.error ?? new ToastError("Failed to save folder."));
    transaction.onabort = () => 
      reject(transaction.error ?? new ToastError("Folder save aborted"));
  });
}

export async function getProjectFolder(
  projectKey: string = LOCAL_PROJECT_KEY
): Promise<FileSystemDirectoryHandle | null> {
  const db = await openPBSDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PROJECT_STORE, "readonly");
    const request = transaction
      .objectStore(PROJECT_STORE)
      .get(projectKey);

    request.onsuccess = () => 
      resolve(request.result ?? null);
    request.onerror = () =>
      reject(request.error ?? new ToastError("Failed to load folder"));
  });
}

export async function clearProjectFolder(
  projectKey: string = LOCAL_PROJECT_KEY
): Promise<void> {
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PROJECT_STORE, "readwrite");
    transaction.objectStore(PROJECT_STORE).delete(projectKey);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => 
      reject(transaction.error ?? new ToastError("Failed to clear project folder."));
    transaction.onabort = () => 
      reject(transaction.error ?? new ToastError("Clearing project folder was aborted."));
  });
}

export async function requestFolderPermission(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  const options = { mode: "readwrite" as const };

  if (await handle.queryPermission(options) === "granted") {
    return true;
  }

  return (
    await handle.requestPermission(options)
  ) === "granted";
}

export async function getPBSDirectory(
  projectKey: string = LOCAL_PROJECT_KEY
): Promise<FileSystemDirectoryHandle> {
  const root = await getProjectFolder(projectKey);

  if (!root) {
    throw new ToastError(
      "No Pokémon Essentials project directory has been selected."
    );
  }

  if (!(await requestFolderPermission(root))) {
    throw new ToastError(
      "Permission to access the project directory was denied."
    );
  }

  for await (const [name, handle] of root.entries()) {
    if (
      handle.kind === "directory" && 
      name.toLowerCase() === "pbs"
    ) {
      return root.getDirectoryHandle(name);
    }
  }

  throw new ToastError("PBS directory was not found.");
}