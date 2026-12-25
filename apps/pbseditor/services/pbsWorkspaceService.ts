import { openPBSDatabase } from "./pbsDatabase";
import { ToastError } from "@/lib/ToastError";

const WORKSPACE_STORE = "workspace";

export interface PBSWorkspaceFile {
  name: string;
  content: string;
  modified: boolean;
}

export async function saveWorkSpaceFile(
  file: PBSWorkspaceFile
): Promise<void> {
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(WORKSPACE_STORE, "readwrite");

    transaction.objectStore(WORKSPACE_STORE).put(
      file,
      file.name
    );

    transaction.oncomplete = () => resolve();

    transaction.onerror = () => 
      reject(
        transaction.error ??
          new ToastError(`Failed to save ${file.name}.`)
      );
    
    transaction.onabort = () =>
      reject(
        transaction.error ?? 
          new ToastError(`Saving ${file.name} was aborted.`)
      );
  });
}

export async function getWorkspaceFile(
  name: string 
): Promise<PBSWorkspaceFile | null> {
  const db = await openPBSDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(WORKSPACE_STORE, "readonly");

    const request = transaction
      .objectStore(WORKSPACE_STORE)
      .get(name);

    request.onsuccess = () => 
      resolve(request.result ?? null);

    request.onerror = () => 
      reject(
        request.error ?? 
          new ToastError(`Failed to load ${name}.`)
      );
  });
}

export async function listWorkspaceFiles(): Promise<string[]> {
  const db = await openPBSDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(WORKSPACE_STORE, "readonly");

    const request = transaction
      .objectStore(WORKSPACE_STORE)
      .getAllKeys();

    request.onsuccess = () => 
      resolve(request.result.map(String));

    request.onerror = () => 
      reject(
        request.error ??
          new ToastError("Failed to list workspace files.")
      );
  });
}

export async function importWorkspaceFiles(
  files: FileList
): Promise<void> {
  for (const file of Array.from(files)) {
    await saveWorkSpaceFile({
      name: file.name,
      content: await file.text(),
      modified: false
    });
  }
}

export async function clearWorkspaceFiles(): Promise<void> {
  const db = await openPBSDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(WORKSPACE_STORE, "readwrite");

    transaction.objectStore(WORKSPACE_STORE).clear();

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => 
      reject(transaction.error ?? new ToastError("Failed to clear workspace files."));
  });
}