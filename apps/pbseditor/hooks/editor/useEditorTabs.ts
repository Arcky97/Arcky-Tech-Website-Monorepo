import { useCallback, useEffect, useRef, useState } from "react";
import { v4 as uuid } from "uuid";
import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";
import getTabName from "@/utils/getTabName";

import type { PBSSchema, PBSEditorEntry } from "@/types/pbs/pbs.type";

import type {
  EditorTab,
  EditorFileData,
  EditorOtherEntries
} from "@/types/editor/editor.type";
import { PBSStorageMode } from "@/types/pbs/pbs-storage.type";

interface UseEditorTabsOptions<S extends PBSSchema> {
  allEntries: EditorFileData<S>[];
  otherEntries: EditorOtherEntries;
  storageMode: PBSStorageMode;
}

export function useEditorTabs<S extends PBSSchema>({
  allEntries,
  otherEntries,
  storageMode
}: UseEditorTabsOptions<S>) {

  const [activeEntries, setActiveEntries] = useState<EditorTab<S>[]>([]);

  const [activeUid, setActiveUid] = useState<string | null>(null);

  const initialized = useRef(false);

  const { showMessage } = useToasts();
  const { t: tTabs } = useT("tabs");

  const resetTabs = useCallback(() => {
    initialized.current = false;
    setActiveEntries([]);
    setActiveUid(null);
  }, []);

  useEffect(() => {
    resetTabs();
  }, [storageMode, resetTabs]);

  // Active Tab
  const activeIndex = activeEntries.findIndex(
    entry => entry.uid === activeUid
  );

  const activeEntry =
    activeIndex >= 0 ? activeEntries[activeIndex] : undefined;

  // Create Tab
  const createNewEntry = (
    data: PBSEditorEntry<S>,
    file: string,
    uid: string = uuid(),
    isImported = false
  ): EditorTab<S> => {

    const entryData = structuredClone(data);
    const initData = structuredClone(data);

    return {
      uid,
      tabName: getTabName(entryData, otherEntries, file),

      data: entryData,
      initData,

      selectedId: initData.id || "",

      file,

      ui: {
        isImported,
        overwrite: typeof entryData.lines.id === "number",
        pendingChanges: []
      }
    };
  };

  // Initialize First Tab
  useEffect(() => {
    if (initialized.current || !allEntries.length) return;

    const firstFile = allEntries.find(
      file => file.data.entries.length > 0
    );

    if (!firstFile) {
      for (const file of allEntries) {
        showMessage({
          entryUid: uuid(),
          message: tTabs("emptyFile", { file: file.name }),
          type: "warning",
          duration: 25000
        });
      }

      return;
    }

    const firstEntry = firstFile.data.entries[0];

    if (!firstEntry) return;

    const tab = createNewEntry(firstEntry, firstFile.name);

    setActiveEntries([tab]);
    setActiveUid(tab.uid);

    initialized.current = true;
  }, [allEntries]);

  return {
    activeEntries,
    setActiveEntries,

    activeUid,
    setActiveUid,

    activeIndex,
    activeEntry,

    createNewEntry,
    resetTabs
  };
}