"use client";

import { useCallback, useMemo } from "react";

import { usePBSConfig } from "@/providers/PBSConfigProvider";

import {
  getPBSDirectory,
} from "@/services/pbsProjectService";

import {
  getWorkspaceFile,
  listWorkspaceFiles,
  saveWorkSpaceFile,
  clearWorkspaceFiles
} from "@/services/pbsWorkspaceService"

import { ToastError } from "@/lib/ToastError";

import type { PBSStorage, PBSStorageMode } from "@/types/pbs/pbs-storage.type";
import downloadTextFile from "@/utils/downloadTextFile";
import filterPBSFiles from "@/utils/filterPBSFiles";

export function usePbsStorage(): PBSStorage {
  const { config } = usePBSConfig();
  const activeProjectKey = config.activeProjectId ?? undefined;

  const mode: PBSStorageMode = config.project.fileAccess
    ? "directory"
    : "upload";

  const readFile = useCallback(
    async (file: string): Promise<string> => {
      if (mode === "upload") {
        const stored = await getWorkspaceFile(file);

        if (!stored) {
          throw new ToastError(
            `PBS file "${file}" was not found in the workspace.`
          );
        }

        return stored.content;
      }

      const directory = await getPBSDirectory(activeProjectKey);
      const handle = await directory.getFileHandle(file);
      const fileData = await handle.getFile();
      return fileData.text(); 
    },
    [mode, activeProjectKey]
  );

  const writeFile = useCallback(
    async (file: string, content: string): Promise<void> => {
      if (mode === "upload") {
        const existing = await getWorkspaceFile(file);
        if (!existing) {
          throw new ToastError(
            `PBS file "${file}" was not found in the workspace.`
          );
        }

        await saveWorkSpaceFile({
          ...existing,
          content,
          modified: true
        });

        return;
      }

      const directory = await getPBSDirectory(activeProjectKey);
      const handle = await directory.getFileHandle(file);
      const writable = await handle.createWritable();

      try {
        await writable.write(content);
        await writable.close();
      } catch (error) {
        await writable.abort().catch(() => undefined);
        throw error;
      }
    }, 
    [mode, activeProjectKey]
  );

  const downloadFile = useCallback(
    async (file: string): Promise<void> => {
      const content = await readFile(file);

      downloadTextFile(file, content);
    },
    [readFile]
  );

  const listFiles = useCallback(
    async (pbsType: string): Promise<string[]> => {
      let files: string[];

      if (mode === "directory") {
        const directory = await getPBSDirectory(activeProjectKey);

        files = [];

        for await (const [name, handle] of directory.entries()) {
          if (handle.kind === "file") {
            files.push(name);
          }
        }
      } else {
        files = await listWorkspaceFiles();
      }
      
      return filterPBSFiles(files, pbsType).sort((a, b) => 
        a.localeCompare(b)
      );
    },
    [mode, activeProjectKey]
  );

  const clearWorkspace = useCallback(async (): Promise<void> => {
    if (mode !== "upload") {
      throw new ToastError(
        "Clearing upload files is only available while file acces is disabled."
      );
    }

    await clearWorkspaceFiles();
  }, [mode]);

  return useMemo(
    () => ({
      mode,
      listFiles,
      readFile,
      writeFile,
      downloadFile,
      clearWorkspace
    }),
    [mode, listFiles, readFile, writeFile, downloadFile]
  );
}