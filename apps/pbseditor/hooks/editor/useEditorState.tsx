"use client";

import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";

import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";

import getTabName from "@/utils/getTabName";

import type {
  PBSSchema,
  PBSEditorEntry
} from "@/types/pbs/pbs.type";

import type {
  EditorHeader,
  EditorTab,
  EditorFileData,
  EditorOtherEntries,
  EditorAction
} from "@/types/editor/editor.type";
import { resources } from "@/types/resources";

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
  const { t: tTabs } = useT("tabs");
  const { t: tToasts } = useT("toasts");
  const { showMessage } = useToasts();

  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;

  const { t: tHeader } = useT(headerKey);

  const changeEntry = useCallback(
    (index: number, action: EditorAction<S>): void => {
      if (index < 0 || index >= activeEntries.length) return;

      // Avoid opening the same entry in multiple tabs
      if (action.type === "select") {
        const currentTab = activeEntries[index];

        const existingTab = activeEntries.find(
          tab => 
            tab.uid !== currentTab.uid &&
            tab.file === currentTab.file &&
            tab.data.id === action.id
        );

        if (existingTab) {
          setActiveEntries(prev => 
            prev.filter(tab => tab.uid !== currentTab.uid)
          );

          setActiveUid(existingTab.uid);
          return;
        }
      }

      setActiveEntries(prev =>
        prev.map((tab, tabIndex) => {
          if (tabIndex !== index) return tab;

          switch (action.type) {
            case "overwrite":
              return {
                ...tab,
                ui: {
                  ...tab.ui,
                  overwrite: !tab.ui.overwrite
                }
              };

            case "field": {
              const data = {
                ...tab.data,
                [action.path]: action.value
              };

              return {
                ...tab,
                data,
                tabName: getTabName(
                  data,
                  otherEntries,
                  tab.file
                )
              };
            }

            case "file": {
              const fileData = allEntries.find(
                entry => entry.name === action.file
              );

              const firstEntry =
                fileData?.data.entries[0] ?? blankEntry();

              if (tab.ui.isImported) {
                return {
                  ...tab,
                  file: action.file
                };
              }

              const data = structuredClone(firstEntry);

              return {
                ...tab,
                file: action.file,
                data,
                initData: structuredClone(data),
                selectedId: data.id,
                tabName: getTabName(
                  data,
                  otherEntries,
                  action.file
                ),
                ui: {
                  ...tab.ui,
                  overwrite: typeof data.lines.id === "number"
                }
              };
            }

            case "select": {
              const fileData = allEntries.find(
                entry => entry.name === tab.file
              );

              const selected = fileData?.data.entries.find(
                entry => entry.id === action.id
              );

              if (!selected) return tab;

              const data = structuredClone(selected);

              return {
                ...tab,
                data,
                initData: structuredClone(data),
                selectedId: data.id,
                tabName: getTabName(
                  data,
                  otherEntries,
                  tab.file
                ),
                ui: {
                  ...tab.ui,
                  overwrite: true
                }
              };
            }

            case "new": {
              const data = blankEntry();

              return {
                ...tab,
                data,
                initData: structuredClone(data),
                selectedId : "",
                tabName: tTabs("newEntry", {
                  header: tHeader("header.name")
                }),
                ui: {
                  ...tab.ui,
                  isImported: false,
                  overwrite: false
                }
              };
            }

            case "reset": {
              const data = structuredClone(tab.initData);

              return {
                ...tab,
                data,
                selectedId: data.id,
                tabName: getTabName(
                  data,
                  otherEntries,
                  tab.file
                ),
                ui: {
                  ...tab.ui,
                  overwrite: typeof data.lines.id === "number"
                }
              };
            }
          }
        })
      );

      // Toast outside the state updater
      if (action.type === "reset") {
        const entry = activeEntries[index];

        showMessage({
          entryUid: activeUid,
          message: entry.selectedId
            ? tToasts("reset.exists", {
                header: tHeader("header.name"),
                dataId: entry.selectedId
              })
            : tToasts("reset.new", {
                header: tHeader("header.name")
              }),
          type: "reset",
          duration: 15000
        });
      }
    },
    [
      activeEntries,
      activeUid,
      allEntries,
      blankEntry,
      header,
      otherEntries,
      setActiveEntries,
      setActiveUid,
      showMessage,
      tTabs,
      tToasts,
      tHeader
    ]
  );

  const isEntryDirty = useCallback(
    (entry?: EditorTab<S>): boolean => {
      if (!entry) return false;

      const { lines: _initLines, ...init } = entry.initData;
      const { lines: _dataLines, ...data } = entry.data;

      return JSON.stringify(init) !== JSON.stringify(data);
    },
    []
  );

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
  }
}