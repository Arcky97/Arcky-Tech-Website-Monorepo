"use client";
import { useCallback, useEffect, useMemo } from "react";
import { useT } from "next-i18next/client";
import { useToasts } from "@/providers/ToastProvider";
import checkDuplicateEntry from "@/lib/checkDuplicateEntry";

import type { RefObject } from "react";

import type { PBSSchema } from "@/types/pbs/pbs.type";

import type {
  EditorHeader,
  EditorTab,
  EditorFileData,
  EditorEntryState,
  EditorDuplicateInfo 
} from "@/types/editor/editor.type";
import { resources } from "@/types/resources";

interface UseEditorValidationOptions<S extends PBSSchema> {
  header: EditorHeader;

  activeEntry?: EditorTab<S>;
  activeEntries: EditorTab<S>[];

  allEntries: EditorFileData<S>[];

  isEntryDirty: (entry?: EditorTab<S>) => boolean;

  isSyncingAfterSave: RefObject<boolean>;
}

const DEFAULT_ENTRY_STATE: EditorEntryState = {
  overwrite: false,
  new: false,
  import: false,
  save: false,
  saveAll: false,
  reset: false,
  delete: false 
};

export function useEditorValidation<S extends PBSSchema>({
  header,
  activeEntry,
  activeEntries,
  allEntries,
  isEntryDirty,
  isSyncingAfterSave
}: UseEditorValidationOptions<S>) {
  const { t: tToasts } = useT("toasts");
  const { showMessage, clearMessageForEntry } = useToasts();

  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;

  const { t: tHeader } = useT(headerKey);

  const getDuplicateInfo = useCallback(
    (entry?: EditorTab<S>) => {
      if (!entry) {
        return { isDuplicate: false };
      }

      return checkDuplicateEntry(
        allEntries,
        entry.data,
        entry.ui.overwrite,
        entry.file
      );
    },
    [allEntries]
  );

  const entryState = useMemo<EditorEntryState>(() => {
    if (!activeEntry) {
      return DEFAULT_ENTRY_STATE;
    }

    const hasChanges = isEntryDirty(activeEntry);

    const isPersisted = 
      typeof activeEntry.initData.lines.id === "number";

    const { isDuplicate } = getDuplicateInfo(activeEntry);

    const dirtyCount = activeEntries.filter(
      isEntryDirty
    ).length;

    return {
      overwrite: isPersisted,
      new: isPersisted,
      import: !activeEntry.ui.isImported,

      save:
        hasChanges &&
        !isDuplicate &&
        Boolean(activeEntry.data.id),

      saveAll:
        dirtyCount > 1,
      
      reset: hasChanges,

      delete:
        isPersisted &&
        !isDuplicate 
    };
  }, [
    activeEntry,
    activeEntries,
    isEntryDirty,
    getDuplicateInfo
  ]);

  useEffect(() => {
    if (!activeEntry) return;
    if (isSyncingAfterSave.current) return;

    const { isDuplicate } = getDuplicateInfo(activeEntry);

    if (isDuplicate) {
      showMessage({
        entryUid: activeEntry.uid,
        message: tToasts("duplicate", {
          header: tHeader("header.name"),
          dataId: activeEntry.data.id
        }),
        type: "warning"
      });
    } else {
      clearMessageForEntry(activeEntry.uid);
    }
  }, [
    activeEntry,
    getDuplicateInfo,
    isSyncingAfterSave,
    showMessage,
    clearMessageForEntry,
    tToasts,
    tHeader
  ]);

  return {
    getDuplicateInfo,
    entryState
  };
}