"use client";

import { useCallback, useMemo } from "react";

import type { PBSSchema } from "@/types/pbs/pbs.type";

import type {
  EditorTab,
  EditorFileData,
  EditorNavAction,
  EditorNavState
} from "@/types/editor/editor.type"

interface UseEditorNavigationOptions<S extends PBSSchema> {
  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  onSelectChange: (id: string) => void;
}

const DEFAULT_NAV_STATE: EditorNavState = {
  first: false,
  previous: false,
  next: false,
  last: false
};

export function useEditorNavigation<S extends PBSSchema>({
  activeUid,
  activeEntries,
  allEntries,
  onSelectChange
}: UseEditorNavigationOptions<S>) {
  
  const activeEntry = useMemo(
    () => activeEntries.find(entry => entry.uid === activeUid),
    [activeEntries, activeUid]
  );

  const activeFile = useMemo(
    () => allEntries.find(file => file.name === activeEntry?.file),
    [allEntries, activeEntry?.file]
  );

  const entries = activeFile?.data.entries ?? [];

  const entryIndex = entries.findIndex(
    entry => entry.uid === activeEntry?.selectedId
  );

  // Navigation state
  const navState = useMemo<EditorNavState>(() => {
    if (
      !activeEntry ||
      !entries.length || 
      entryIndex === -1
    ) {
      return DEFAULT_NAV_STATE
    }

    const lastIndex = entries.length - 1;

    return {
      first: entryIndex > 0,
      previous: entryIndex > 0,
      next: entryIndex < lastIndex,
      last: entryIndex < lastIndex
    };
  }, [activeEntry, entries, entryIndex]);

  // Navigate between entries
  const handleNav = useCallback(
    (action: EditorNavAction): void => {
      if (
        !activeEntry || 
        !entries.length ||
        entryIndex === -1
      ) return;

      const lastIndex = entries.length - 1;

      let targetIndex: number;

      switch (action) {
        case "first":
          targetIndex = 0;
          break;
        
        case "previous":
          targetIndex = Math.max(0, entryIndex - 1);
          break;

        case "next":
          targetIndex = Math.min(lastIndex, entryIndex + 1);
          break;

        case "last":
          targetIndex = lastIndex;
          break;
      }

      const target = entries[targetIndex];

      if (!target) return;

      onSelectChange(target.id);
    },
    [activeEntry, entries, entryIndex, onSelectChange]
  );

  return {
    handleNav,
    navState
  };
}