"use client";

import { useCallback, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";

import { useT } from "next-i18next/client";

import { useToasts } from "@/providers/ToastProvider";
import { useToastError } from "../useToastError";

import type { 
  PBSEditorEntry,
  PBSEntry,
  PBSParseResult,
  PBSSchema 
} from "@/types/pbs/pbs.type";

import type {
  EditorHeader,
  EditorTab,
  EditorFileData,
  SaveEntryResult,
  SaveEntryInput,
  SaveEntriesResult,
  DeleteEntryResult,
  DuplicateEntryResult,
  EditorOtherEntries
} from "@/types/editor/editor.type";

import type { resources } from "@/types/resources";
import type { PBSImportConfig, TSVImportResult, TSVRow } from "@/types/pbs/pbs-import.type";
import { importTsvFile } from "@/services/pbsTsvImportService";
import getTabName from "@/utils/getTabName";
import { ToastError } from "@/lib/ToastError";
import { importFromProject } from "@/services/pbsCrossProjectImportService";
import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { recordActivity, removeActivity } from "@/services/pbsActivityLog";

interface UseEditorCommandsOptions<S extends PBSSchema> {
  header: EditorHeader,

  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  files: string[];
  otherEntries: EditorOtherEntries;

  pbsType: string;

  parser: (content: string) => PBSParseResult<S>;

  setActiveUid: Dispatch<SetStateAction<string | null>>;
  setActiveEntries: Dispatch<SetStateAction<EditorTab<S>[]>>;

  createNewEntry: (
    data: EditorTab<S>["data"],
    file: string,
    uid?: string,
    isImported?: boolean
  ) => EditorTab<S>;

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
  ) => Promise<DeleteEntryResult<S>>;

  getDirtyEntries: () => Array<{
    entry: EditorTab<S>;
    index: number;
  }>;

  getDuplicateInfo: (
    entry?: EditorTab<S>
  ) => DuplicateEntryResult;

  blankEntry: () => PBSEditorEntry<S>;

  isSyncingAfterSave: RefObject<boolean>;

  importConfig?: PBSImportConfig<S>;
}

export function useEditorCommands<S extends PBSSchema>({
  header,
  activeUid,
  activeEntries,
  allEntries,
  files,
  otherEntries,
  pbsType,
  parser,
  setActiveUid,
  setActiveEntries,
  createNewEntry,
  saveEntry,
  saveEntries,
  deleteEntry,
  getDirtyEntries,
  getDuplicateInfo,
  blankEntry,
  isSyncingAfterSave,
  importConfig
}: UseEditorCommandsOptions<S>) {

  const [isSavingAll, setIsSavingAll] = useState(false);
  const [pendingImport, setPendingImport] =
    useState<TSVImportResult | null>(null);

  const { t: tToasts } = useT("toasts");
  const { showMessage } = useToasts();
  const { handleError } = useToastError();
  const { config, isSignedIn } = usePBSConfig();
  const projectKey = config.activeProjectId ?? "local";
  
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

        const savedData = structuredClone(result.savedEntry);

        setActiveEntries(prev => 
          prev.map(entry => 
         
            entry.uid === tab.uid
              ? {
                  ...entry,
                  data: savedData,
                  initData: structuredClone(savedData),
                  selectedId: savedData.id,
                  ui: {
                    ...entry.ui,
                    overwrite: true,
                    isImported: false
                  }
                }
              : entry
          )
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

        void recordActivity(isSignedIn, projectKey, {
          pbsType,
          file: tab.file,
          entryId: savedData.id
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
      isSyncingAfterSave,
      isSignedIn,
      projectKey,
      pbsType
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
            uid: entry.uid,
            id: entry.selectedId,
            entry: entry.data,
            file: entry.file,
            overwrite: entry.ui.overwrite
          })
        );

        const result = await saveEntries(changes);

        const savedByUid = new Map(
          result.savedEntries.map(saved => [
            saved.uid,
            saved.entry
          ])
        );

        setActiveEntries(prev =>
          prev.map(tab => {
            const saved = savedByUid.get(tab.uid);

            if (!saved) return tab;

            const data = structuredClone(saved);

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

        for (const saved of result.savedEntries) {
          void recordActivity(isSignedIn, projectKey, {
            pbsType,
            file: saved.file,
            entryId: saved.entry.id
          });
        }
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
      isSyncingAfterSave,
      isSignedIn,
      projectKey,
      pbsType
    ]
  );

  const handleDelete = useCallback(
    async (index: number): Promise<boolean> => {
      const tab = activeEntries[index];

      if (!tab) return false;

      const confirmed = window.confirm(
        `Delete ${header.singular} "${tab.data.id}"?`
      );

      if (!confirmed) return false;

      try {
        isSyncingAfterSave.current = true;

        const result = await deleteEntry(
          tab.selectedId,
          tab.file
        );

        const remaining = activeEntries.filter(
          entry => entry.uid !== tab.uid
        );

        if (remaining.length > 0) {
          setActiveEntries(remaining);

          if (activeUid === tab.uid) {
            setActiveUid(
              remaining[Math.max(0, index - 1)].uid
            );
          }
        } else {
          const firstFile = result.data.find(
            file => file.data.entries.length > 0
          );

          if (firstFile) {
            const firstEntry = firstFile.data.entries[0];

            const newTab = createNewEntry(
              firstEntry,
              firstFile.name
            );

            setActiveEntries([newTab]);
            setActiveUid(newTab.uid);
          } else {
            setActiveEntries([]);
            setActiveUid(null);
          }
        }

        showMessage({
          entryUid: tab.uid,
          message: tToasts("delete.success", {
            header: tHeader("header.name"),
            dataId: tab.selectedId
          }),
          type: "delete",
          duration: 15000
        });

        void removeActivity(isSignedIn, projectKey, { pbsType, file: tab.file, entryId: tab.selectedId});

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
      activeUid,
      header,
      deleteEntry,
      createNewEntry,
      setActiveEntries,
      setActiveUid,
      showMessage,
      handleError,
      tToasts,
      tHeader,
      isSyncingAfterSave,
      isSignedIn,
      projectKey,
      pbsType
    ]
  );

  const prepareImport = useCallback(
    async (file: File): Promise<void> => {
      if (!importConfig) return;

      try {
        const result = await importTsvFile(
          file,
          header.plural,
          importConfig
        );

        setPendingImport(result);
      } catch (error) {
        handleError(error);
      }
    },
    [header.plural, importConfig, handleError]
  );

  const confirmImport = useCallback((): void => {
    if (!pendingImport) return;

    const updates = new Map<string, TSVRow>();
    const creations: EditorTab<S>[] = [];

    for (const imported of pendingImport.report.entries) {
      // Check if the entry is already open
      const openTab = activeEntries.find(
        tab => tab.selectedId === imported.id
      );

      if (openTab) {
        updates.set(openTab.uid, imported);
        continue;
      }

      // Check if the entry exists in a PBS file
      let existingFile: EditorFileData<S> | undefined;
      let existingEntry: PBSEntry<S> | undefined;

      for (const file of allEntries) {
        const match = file.data.entries.find(
          entry => entry.id === imported.id
        );

        if (match) {
          existingFile = file;
          existingEntry = match;
          break;
        }
      }

      // Existing PBS Entry
      if (existingFile && existingEntry) {
        const tab = createNewEntry(
          existingEntry,
          existingFile.name,
          crypto.randomUUID(),
          true
        );

        const data = {
          ...structuredClone(existingEntry),
          ...imported
        };

        creations.push({
          ...tab,
          data,
          initData: structuredClone(existingEntry),
          selectedId: existingEntry.id,
          tabName: getTabName(
            data,
            otherEntries,
            existingFile.name
          ),
          ui: {
            ...tab.ui,
            isImported: true,
            overwrite: true
          }
        });

        continue;
      }

      if (
        !files.length &&
        pendingImport.report.entries.some(imported =>
          !allEntries.some(file =>
            file.data.entries.some(entry => entry.id === imported.id)
          )
        )
      ) {
        handleError(
          new ToastError(
            "Cannot import new entries because no PBS file is available."
          )
        );

        return;
      }

      // New PBS Entry
      const file = files[0];

      if (!file) continue;

      const blank = blankEntry();

      const data = {
        ...blank,
        ...imported
      };

      const tab = createNewEntry(
        data,
        file,
        crypto.randomUUID(),
        true
      );

      creations.push({
        ...tab,
        data,
        initData: structuredClone(blank),
        selectedId: "",
        tabName: getTabName(
          data, 
          otherEntries,
          file
        ),
        ui: {
          ...tab.ui,
          isImported: true,
          overwrite: false
        }
      });
    }

    // Apply all tab updates in one state update
    setActiveEntries(prev => [
      ...prev.map(tab => {
        const imported = updates.get(tab.uid);

        if (!imported) return tab;

        const data = {
          ...tab.data,
          ...imported
        };

        return {
          ...tab,
          data,
          tabName: getTabName(
            data,
            otherEntries,
            tab.file
          ),
          ui: {
            ...tab.ui,
            isImported: true
          }
        };
      }),
      ...creations
    ]);

    if (creations.length > 0) {
      setActiveUid(creations[0].uid);
    }

    showMessage({
      entryUid: activeUid,
      message: tToasts("import.success", {
        amount: updates.size + creations.length,
        header: tHeader(`header.${
          updates.size + creations.length === 1
            ? "name"
            : "plural"
          }`
        )
      }),
      type: "import",
      duration: 15000
    });

    setPendingImport(null);
  }, [
    pendingImport,
    activeEntries,
    allEntries,
    files,
    blankEntry,
    createNewEntry,
    otherEntries,
    setActiveUid,
    setActiveEntries,
    setActiveUid,
    showMessage,
    tToasts,
    tHeader
  ]);

  const cancelImport = () => setPendingImport(null);

  const prepareImportFromProject = useCallback(
    async (sourceProjectId: string): Promise<void> => {
      if (!importConfig) return;

      try {
        const result = await importFromProject(
          sourceProjectId,
          pbsType,
          header.plural,
          parser,
          importConfig
        );

        setPendingImport(result);
      } catch (error) {
        handleError(error);
      }
    },
    [pbsType, parser, header.plural, importConfig, handleError]
  );

  return {
    isSavingAll,
    handleSave,
    handleSaveAll,
    handleDelete,
    pendingImport,
    prepareImport,
    prepareImportFromProject,
    confirmImport,
    cancelImport
  }
}