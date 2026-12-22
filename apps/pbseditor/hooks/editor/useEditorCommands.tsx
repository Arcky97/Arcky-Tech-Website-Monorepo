"use client";

import { useCallback, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";

import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";
import { useToastError } from "../useToastError";

import type { 
  PBSSchema 
} from "@/types/pbs/pbs.type";

import type {
  EditorHeader,
  EditorTab,
  EditorFileData,
  SaveEntryResult,
  DeleteEntryResult,
  SaveEntryInput,
  SaveEntriesResult,
  DuplicateEntryResult
} from "@/types/editor/editor.type";
import { resources } from "@/types/resources";

interface UseEditorCommandsOptions<S extends PBSSchema> {
  header: EditorHeader,

  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  files: string[];

  setActiveUid: Dispatch<SetStateAction<string | null>>;
  setActiveEntries: Dispatch<SetStateAction<EditorTab<S>[]>>;

  createNewEntry: (
    data: EditorTab<S>["data"],
    file: string,
    uid?: string,
    isImported?: boolean
  ) => EditorTab<S>;

  isEntryDirty: (entry?: EditorTab<S>) => boolean;

  saveEntry: (
    id: string,
    entry: EditorTab<S>["data"],
    file: string,
    overwrite: boolean
  ) => Promise<SaveEntryResult<S>>;

  saveEntries: (
    changes: SaveEntryInput<S>[]
  ) => Promise<SaveEntriesResult<S>>;

  deleteEntry: (
    id: string,
    file: string
  ) => Promise<SaveEntriesResult<S>>;

  getDirtyEntries: () => Array<{
    entry: EditorTab<S>;
    index: number;
  }>;

  getDuplicateInfo: (
    entry?: EditorTab<S>
  ) => DuplicateEntryResult;

  isSyncingAfterSave: RefObject<boolean>;
}

export function useEditorCommands<S extends PBSSchema>({
  header,
  activeUid,
  activeEntries,
  allEntries,
  files,
  setActiveUid,
  setActiveEntries,
  createNewEntry,
  isEntryDirty,
  saveEntry,
  saveEntries,
  deleteEntry,
  getDirtyEntries,
  getDuplicateInfo,
  isSyncingAfterSave
}: UseEditorCommandsOptions<S>) {
  const [isSavingAll, setIsSavingAll] = useState(false);

  const { t: tToasts } = useT("toasts");
  const { showMessage } = useToasts();
  const { handleError } = useToastError();
  
  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;

  const { t: tHeader } = useT(headerKey);

  const handleSave = useCallback(
    async (index: number): Promise<boolean> => {
      const tab = activeEntries[index];

      if (!tab) return false;

      if (getDuplicateInfo(tab).isDuplicate) {
        showMessage({
          entryUid: tab.uid,
          message: tToasts("duplicate", {
            header: tHeader("header.name"),
            dataId: tab.data.id
          }),
          type: "warning"
        });

        return false;
      }

      try {
        isSyncingAfterSave.current = true;

        const result = await saveEntry(
          tab.selectedId,
          tab.data,
          tab.file,
          tab.ui.overwrite
        );

        setActiveEntries(prev => 
          prev.map(entry => {
            if (entry.uid !== tab.uid) return entry;

            const savedData = structuredClone(result.savedEntry);

            return {
              ...entry,
              data: savedData,
              initData: structuredClone(savedData),
              selectedId: savedData.id,
              ui: {
                ...entry.ui,
                overwrite: true,
                isImported: false
              }
            };
          })
        );

        showMessage({
          entryUid: tab.uid,
          message: tToasts("save.success", {
            header: tHeader("header.name"),
            dataId: tab.data.id
          }),
          type: "save",
          duration: 15000
        });

        return true;
      } catch (error) {
        handleError(error);
        return false;
      } finally {
        isSyncingAfterSave.current = false;
      }
    },
    [
      activeEntries,
      saveEntry,
      getDuplicateInfo,
      setActiveEntries,
      showMessage,
      handleError,
      tToasts,
      tHeader,
      isSyncingAfterSave
    ]
  );

  const handleSaveAll = useCallback(
    async (): Promise<void> => {
      const dirty = getDirtyEntries();

      if (!dirty.length) return;

      for (const { entry } of dirty) {
        if (getDuplicateInfo(entry).isDuplicate) {
          showMessage({
            entryUid: entry.uid,
            message: tToasts("duplicate", {
              header: tHeader("header.name"),
              dataId: entry.data.id
            }),
            type: "warning"
          });

          return;
        }
      }

      setIsSavingAll(true);
      isSyncingAfterSave.current = true;

      try {
        const changes: SaveEntryInput<S>[] = dirty.map(
          ({ entry }) => ({
            id: entry.selectedId,
            entry: entry.data,
            file: entry.file,
            overwrite: entry.ui.overwrite
          })
        );

        const result = await saveEntries(changes);

        setActiveEntries(prev =>
          prev.map(tab => {
            const saved = result.savedEntries.find(
              item =>
                item.file === tab.file &&
                item.entry.id === tab.data.id
            );

            if (!saved) return tab;

            const data = structuredClone(saved.entry);

            return {
              ...tab,
              data,
              initData: structuredClone(data),
              selectedId: data.id,
              ui: {
                ...tab.ui,
                overwrite: true,
                isImported: false
              }
            };
          })
        );

        showMessage({
          entryUid: activeUid,
          message: tToasts("saveall.success", {
            amount: dirty.length,
            header: tHeader("header.plural")
          }),
          type: "save",
          duration: 15000
        });
      } catch (error) {
        handleError(error);
      } finally {
        isSyncingAfterSave.current = false;
        setIsSavingAll(false);
      }
    },
    [
      activeUid,
      getDirtyEntries,
      getDuplicateInfo,
      saveEntries,
      setActiveEntries,
      showMessage,
      handleError,
      tToasts,
      tHeader,
      isSyncingAfterSave
    ]
  );

  // Delete and Import will be connected to their
  // respective services next todo.

  return {
    isSavingAll,
    handleSave,
    handleSaveAll
  }
}