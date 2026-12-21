import { useCallback, useMemo } from "react";

import type {
  EditorFileData,
  EditorTab
} from "@/types/editor/editor.type";
import type { PBSSchema } from "@/types/pbs/pbs.type";

export type EditorNavigationAction =
  | "first"
  | "previous"
  | "next"
  | "last";

interface UseEditorNavigationOptions<S extends PBSSchema> {
  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  onSelectChange: (id: string) => void;
}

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

  const file = useMemo(
    () =>
      activeEntry
        ? allEntries.find(item => item.name === activeEntry.file)
        : undefined,
    [activeEntry, allEntries]
  );

  const entryIndex =
    file?.data.entries.findIndex(
      entry => entry.id === activeEntry?.selectedId
    ) ?? -1;

  const navState = useMemo(() => {
    if (!file || entryIndex < 0) {
      return {
        first: false,
        previous: false,
        next: false,
        last: false
      };
    }

    const lastIndex = file.data.entries.length - 1;
    return {
      first: entryIndex > 0,
      previous: entryIndex > 0,
      next: entryIndex < lastIndex,
      last: entryIndex < lastIndex
    };
  }, [entryIndex, file]);

  const handleNav = useCallback(
    (action: EditorNavigationAction) => {
      if (!file || entryIndex < 0) return;

      const lastIndex = file.data.entries.length - 1;
      const openIndexes = new Set(
        activeEntries
          .filter(entry => entry.file === file.name)
          .map(entry =>
            file.data.entries.findIndex(
              item => item.id === entry.selectedId
            )
          )
          .filter(index => index >= 0)
      );

      let nextIndex: number;

      switch (action) {
        case "first":
          nextIndex = 0;
          break;
        case "last":
          nextIndex = lastIndex;
          break;
        case "previous":
          nextIndex = Math.max(0, entryIndex - 1);
          while (nextIndex > 0 && openIndexes.has(nextIndex)) {
            nextIndex--;
          }
          break;
        case "next":
          nextIndex = Math.min(lastIndex, entryIndex + 1);
          while (
            nextIndex < lastIndex &&
            openIndexes.has(nextIndex)
          ) {
            nextIndex++;
          }
          break;
        default:
          return;
      }

      const nextEntry = file.data.entries[nextIndex];
      if (nextEntry && nextIndex !== entryIndex) {
        onSelectChange(nextEntry.id);
      }
    },
    [activeEntries, entryIndex, file, onSelectChange]
  );

  return {
    handleNav,
    navState
  };
}