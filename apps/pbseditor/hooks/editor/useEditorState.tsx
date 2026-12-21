import { useCallback, type Dispatch, type SetStateAction } from "react";
import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";
import getTabName from "@/utils/getTabName";

import type {
  EditorFileData,
  EditorHeader,
  EditorOtherEntries,
  EditorTab
} from "@/types/editor/editor.type";
import type {
  PBSEditorEntry,
  PBSSchema
} from "@/types/pbs/pbs.type";

export type EditorChangeAction<
  S extends PBSSchema,
  K extends keyof PBSEditorEntry<S>
> =
  | { type: "file"; file: string }
  | { type: "select"; id: string }
  | {
      type: "field";
      path: K;
      value: PBSEditorEntry<S>[K];
    }
  | { type: "overwrite" }
  | { type: "new" }
  | { type: "reset" };

interface UseEditorStateOptions<S extends PBSSchema> {
  header: EditorHeader;
  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  setActiveUid: Dispatch<SetStateAction<string | null>>;
  setActiveEntries: Dispatch<SetStateAction<EditorTab<S>[]>>;
  blankEntry: () => PBSEditorEntry<S>;
  otherEntries: EditorOtherEntries;
}

export function useEditorState<S extends PBSSchema>({
  header,
  activeUid,
  activeEntries,
  allEntries,
  setActiveUid,
  setActiveEntries,
  blankEntry,
  otherEntries
}: UseEditorStateOptions<S>) {
  const { showMessage } = useToasts();
  const { t } = useT("toasts");

  const changeEntry = useCallback(
    <K extends keyof PBSEditorEntry<S>>(
      index: number,
      action: EditorChangeAction<S, K>
    ) => {
      if (index < 0 || index >= activeEntries.length) return;

      const current = activeEntries[index];

      if (!current) return;

      if (action.type === "select") {
        const existingTab = activeEntries.find(
          entry =>
            entry.uid !== current.uid &&
            entry.file === current.file &&
            entry.selectedId === action.id
        );

        if (existingTab) {
          setActiveEntries(previous =>
            previous.filter(entry => entry.uid !== current.uid)
          );
          setActiveUid(existingTab.uid);
          return;
        }
      }

      setActiveEntries(previous => {
        const copy = [...previous];
        const existing = copy[index];

        if (!existing) return previous;

        const entry: EditorTab<S> = {
          ...existing,
          data: structuredClone(existing.data),
          initData: structuredClone(existing.initData),
          ui: { ...existing.ui }
        };

        switch (action.type) {
          case "overwrite":
            entry.ui.overwrite = !entry.ui.overwrite;
            break;

          case "field":
            entry.data = {
              ...entry.data,
              [action.path]: action.value
            };
            entry.tabName = getTabName(
              entry.data,
              otherEntries,
              entry.file
            );
            break;

          case "file": {
            entry.file = action.file;

            if (!entry.ui.isImported) {
              const firstEntry =
                allEntries.find(file => file.name === action.file)
                  ?.data.entries[0] ?? blankEntry();
              const cloned = structuredClone(firstEntry);

              entry.data = cloned;
              entry.initData = structuredClone(cloned);
              entry.selectedId = cloned.id;
              entry.tabName = getTabName(
                cloned,
                otherEntries,
                entry.file
              );
              entry.ui.overwrite =
                typeof cloned.lines.id === "number";
            }
            break;
          }

          case "select": {
            const selected = allEntries
              .find(file => file.name === entry.file)
              ?.data.entries.find(item => item.id === action.id);

            if (!selected) return previous;

            const cloned = structuredClone(selected);
            entry.selectedId = action.id;
            entry.data = cloned;
            entry.initData = structuredClone(cloned);
            entry.tabName = getTabName(
              cloned,
              otherEntries,
              entry.file
            );
            entry.ui.overwrite = true;
            break;
          }

          case "new": {
            const blank = blankEntry();
            entry.data = structuredClone(blank);
            entry.initData = structuredClone(blank);
            entry.selectedId = "";
            entry.ui.isImported = false;
            entry.ui.overwrite = false;
            entry.tabName = `New ${header.singular}`;
            break;
          }

          case "reset": {
            const resetData = structuredClone(entry.initData);
            entry.selectedId = resetData.id || "";
            entry.data = resetData;
            entry.tabName = getTabName(
              resetData,
              otherEntries,
              entry.file
            );
            entry.ui.overwrite =
              typeof resetData.lines.id === "number";

            showMessage({
              entryUid: activeUid,
              message: entry.selectedId
                ? t("toasts.reset.exists", {
                    header: header.singular,
                    dataId: entry.selectedId,
                    defaultValue:
                      `${header.singular} "${entry.selectedId}" was reset.`
                  })
                : t("toasts.reset.new", {
                    header: header.singular,
                    defaultValue:
                      `New ${header.singular} was reset.`
                  }),
              type: "reset",
              duration: 15000
            });
            break;
          }
        }

        copy[index] = entry;
        return copy;
      });
    },
    [
      activeEntries,
      activeUid,
      allEntries,
      blankEntry,
      header.singular,
      otherEntries,
      setActiveEntries,
      setActiveUid,
      showMessage,
      t
    ]
  );

  const isEntryDirty = useCallback((entry?: EditorTab<S>): boolean => {
    if (!entry) return false;

    const withoutLines = (value: PBSEditorEntry<S>) =>
      Object.fromEntries(
        Object.entries(value).filter(([key]) => key !== "lines")
      );

    return (
      JSON.stringify(withoutLines(entry.initData)) !==
      JSON.stringify(withoutLines(entry.data))
    );
  }, []);

  const getDirtyEntries = useCallback(
    () =>
      activeEntries
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => isEntryDirty(entry)),
    [activeEntries, isEntryDirty]
  );

  return {
    changeEntry,
    isEntryDirty,
    getDirtyEntries
  };
}