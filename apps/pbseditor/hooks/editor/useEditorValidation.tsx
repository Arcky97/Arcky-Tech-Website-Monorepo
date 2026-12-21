import { useCallback, useEffect, useMemo, type RefObject } from "react";
import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";

import type {
  EditorFileData,
  EditorHeader,
  EditorTab
} from "@/types/editor/editor.type";
import type { PBSSchema } from "@/types/pbs/pbs.type";

export interface DuplicateInfo {
  isDuplicate: boolean;
  message?: string;
}

interface UseEditorValidationOptions<S extends PBSSchema> {
  header: EditorHeader;
  activeEntry?: EditorTab<S>;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  isEntryDirty: (entry?: EditorTab<S>) => boolean;
  isSyncingAfterSaveRef: RefObject<boolean>;
}

export function useEditorValidation<S extends PBSSchema>({
  header,
  activeEntry,
  activeEntries,
  allEntries,
  isEntryDirty,
  isSyncingAfterSaveRef
}: UseEditorValidationOptions<S>) {
  const { showMessage, clearMessageForEntry } = useToasts();
  const { t } = useT("toasts");

  const getDuplicateInfo = useCallback(
    (entry?: EditorTab<S>): DuplicateInfo => {
      const updatedId = entry?.data.id.trim();

      if (!entry || !updatedId) {
        return { isDuplicate: false };
      }

      const updatedLineId = entry.data.lines.id;
      const isNewEntry = typeof updatedLineId !== "number";

      const isDuplicate = allEntries.some(file =>
        file.data.entries.some(existing => {
          if (existing.id !== updatedId) return false;

          if (
            file.name === entry.file &&
            !isNewEntry &&
            entry.ui.overwrite
          ) {
            return existing.lines.id !== updatedLineId;
          }

          return true;
        })
      );

      return {
        isDuplicate,
        message: isDuplicate
          ? t("toasts.duplicate", {
              header: header.singular,
              dataId: updatedId,
              defaultValue:
                `${header.singular} "${updatedId}" already exists.`
            })
          : undefined
      };
    },
    [allEntries, header.singular, t]
  );

  useEffect(() => {
    if (!activeEntry || isSyncingAfterSaveRef.current) return;

    const { isDuplicate, message } = getDuplicateInfo(activeEntry);

    if (isDuplicate) {
      showMessage({
        entryUid: activeEntry.uid,
        message: message ??
          `${header.singular} "${activeEntry.data.id}" already exists.`,
        type: "warning"
      });
      return;
    }

    clearMessageForEntry(activeEntry.uid);
  }, [
    activeEntry,
    clearMessageForEntry,
    getDuplicateInfo,
    header.singular,
    isSyncingAfterSaveRef,
    showMessage
  ]);

  const entryState = useMemo(() => {
    if (!activeEntry) return {};

    const hasChanges = isEntryDirty(activeEntry);
    const isExisting =
      typeof activeEntry.initData.lines.id === "number" &&
      !hasChanges;
    const duplicate =
      getDuplicateInfo(activeEntry).isDuplicate;

    return {
      overwrite: !isExisting,
      new: !isExisting,
      import: !activeEntry.ui.isImported,
      save: hasChanges &&
        !duplicate &&
        Boolean(activeEntry.data.id.trim()),
      saveAll:
        hasChanges &&
        activeEntries.some(
          entry =>
            entry.uid !== activeEntry.uid &&
            isEntryDirty(entry)
        ),
      reset: hasChanges,
      delete: isExisting && !duplicate
    };
  }, [
    activeEntries,
    activeEntry,
    getDuplicateInfo,
    isEntryDirty
  ]);

  return {
    getDuplicateInfo,
    entryState
  };
}