import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction
} from "react";
import { useT } from "next-i18next/client";
import { v4 as uuid } from "uuid";

import { useToastError } from "@/hooks/useToastError";
import { useToasts } from "@/providers/ToastProvider";

import type {
  DeleteEntryResult,
  EditorFileData,
  EditorHeader,
  EditorTab,
  SaveEntryResult
} from "@/types/editor/editor.type";
import type {
  PBSEditorEntry,
  PBSSchema
} from "@/types/pbs/pbs.type";
import type { DuplicateInfo } from "./useEditorValidation";

interface UseEditorCommandsOptions<S extends PBSSchema> {
  header: EditorHeader;
  activeUid: string | null;
  activeEntries: EditorTab<S>[];
  allEntries: EditorFileData<S>[];
  files: string[];
  setActiveUid: Dispatch<SetStateAction<string | null>>;
  setActiveEntries: Dispatch<SetStateAction<EditorTab<S>[]>>;
  createNewEntry: (
    data: PBSEditorEntry<S>,
    file: string,
    uid?: string,
    isImported?: boolean
  ) => EditorTab<S>;
  blankEntry: () => PBSEditorEntry<S>;
  isEntryDirty: (entry?: EditorTab<S>) => boolean;
  saveEntry: (
    id: string,
    entry: PBSEditorEntry<S>,
    file: string,
    overwrite: boolean
  ) => Promise<SaveEntryResult<S>>;
  deleteEntry: (
    id: string,
    file: string
  ) => Promise<DeleteEntryResult<S>>;
  getDirtyEntries: () => Array<{
    entry: EditorTab<S>;
    index: number;
  }>;
  getDuplicateInfo: (entry?: EditorTab<S>) => DuplicateInfo;
  isSyncingAfterSaveRef: RefObject<boolean>;
}

function parseTsv(content: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const pushCell = () => {
    row.push(cell.trim());
    cell = "";
  };

  const pushRow = () => {
    pushCell();
    if (row.some(value => value.length > 0)) rows.push(row);
    row = [];
  };

  for (let index = 0; index < content.length; index++) {
    const character = content[index];

    if (quoted && character === "\"" && content[index + 1] === "\"") {
      cell += "\"";
      index++;
    } else if (character === "\"") {
      quoted = !quoted;
    } else if (character === "\t" && !quoted) {
      pushCell();
    } else if (
      (character === "\n" || character === "\r") &&
      !quoted
    ) {
      if (character === "\r" && content[index + 1] === "\n") {
        index++;
      }
      pushRow();
    } else {
      cell += character;
    }
  }

  if (cell.length > 0 || row.length > 0) pushRow();
  if (rows.length < 2) return [];

  const [headers, ...values] = rows;

  return values.map(valuesRow =>
    Object.fromEntries(
      headers.map((header, index) => [
        header,
        valuesRow[index] ?? ""
      ])
    )
  );
}

async function selectTsvFile(): Promise<File | null> {
  return new Promise(resolve => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".tsv,text/tab-separated-values";
    input.style.display = "none";

    let settled = false;
    const finish = (file: File | null) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(file);
    };

    input.addEventListener(
      "change",
      () => finish(input.files?.[0] ?? null),
      { once: true }
    );
    input.addEventListener("cancel", () => finish(null), {
      once: true
    });

    document.body.append(input);
    input.click();
  });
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
  blankEntry,
  isEntryDirty,
  saveEntry,
  deleteEntry,
  getDirtyEntries,
  getDuplicateInfo,
  isSyncingAfterSaveRef
}: UseEditorCommandsOptions<S>) {
  const [isSavingAll, setIsSavingAll] = useState(false);
  const { showMessage } = useToasts();
  const { handleError } = useToastError();
  const { t } = useT("toasts");

  useEffect(() => {
    if (!allEntries.length) return;

    setActiveEntries(previous =>
      previous.map(entry => {
        if (isEntryDirty(entry)) return entry;

        const parsed = allEntries
          .find(file => file.name === entry.file)
          ?.data.entries.find(item => item.id === entry.selectedId);

        if (!parsed) return entry;

        return {
          ...entry,
          data: structuredClone(parsed),
          initData: structuredClone(parsed),
          ui: {
            ...entry.ui,
            overwrite: true
          }
        };
      })
    );

    isSyncingAfterSaveRef.current = false;
  }, [
    allEntries,
    isEntryDirty,
    isSyncingAfterSaveRef,
    setActiveEntries
  ]);

  const handleSave = useCallback(
    async (
      index: number,
      notify = true,
      batch = false
    ): Promise<boolean> => {
      const entry = activeEntries[index];
      if (!entry) return false;

      isSyncingAfterSaveRef.current = true;

      try {
        const result = await saveEntry(
          entry.selectedId,
          entry.data,
          entry.file,
          entry.ui.overwrite
        );

        setActiveEntries(previous => {
          const copy = [...previous];
          const current = copy[index];

          if (!current) return previous;

          copy[index] = {
            ...current,
            data: structuredClone(result.savedEntry),
            initData: structuredClone(result.savedEntry),
            selectedId: result.savedEntry.id,
            ui: {
              ...current.ui,
              isImported: false,
              overwrite: true
            }
          };

          return copy;
        });

        if (!batch && notify) {
          showMessage({
            entryUid: entry.uid,
            message: t("toasts.save.success", {
              header: header.singular,
              dataId: result.savedEntry.id,
              defaultValue:
                `${header.singular} "${result.savedEntry.id}" was saved.`
            }),
            type: "save",
            duration: 15000
          });
        }

        return true;
      } catch (error) {
        handleError(error);
        isSyncingAfterSaveRef.current = false;
        return false;
      }
    },
    [
      activeEntries,
      handleError,
      header.singular,
      isSyncingAfterSaveRef,
      saveEntry,
      setActiveEntries,
      showMessage,
      t
    ]
  );

  const handleDelete = useCallback(
    async (index: number): Promise<boolean> => {
      const entry = activeEntries[index];
      if (!entry) return false;

      try {
        const result = await deleteEntry(
          entry.selectedId,
          entry.file
        );

        showMessage({
          entryUid: entry.uid,
          message: t("toasts.delete.success", {
            header: header.singular,
            dataId: entry.selectedId,
            defaultValue:
              `${header.singular} "${entry.selectedId}" was deleted.`
          }),
          type: "delete",
          duration: 15000
        });

        if (activeEntries.length > 1) {
          const remaining = activeEntries.filter(
            (_, entryIndex) => entryIndex !== index
          );
          const nextEntry =
            remaining[Math.max(0, index - 1)] ?? remaining[0];

          setActiveEntries(remaining);
          setActiveUid(nextEntry?.uid ?? null);
          return true;
        }

        const firstFile = result.data.find(
          file => file.data.entries.length > 0
        );
        const firstEntry = firstFile?.data.entries[0];

        if (!firstFile || !firstEntry) {
          const blank = blankEntry();
          const replacement = createNewEntry(
            blank,
            entry.file,
            entry.uid
          );

          setActiveEntries([replacement]);
          setActiveUid(replacement.uid);
          return true;
        }

        const replacement = createNewEntry(
          firstEntry,
          firstFile.name,
          entry.uid
        );
        setActiveEntries([replacement]);
        setActiveUid(replacement.uid);
        return true;
      } catch (error) {
        handleError(error);
        return false;
      }
    },
    [
      activeEntries,
      blankEntry,
      createNewEntry,
      deleteEntry,
      handleError,
      header.singular,
      setActiveEntries,
      setActiveUid,
      showMessage,
      t
    ]
  );

  const handleImport = useCallback(async (): Promise<void> => {
    const normalizedHeader = header.plural
      .toLowerCase()
      .replaceAll(" ", "");

    if (
      ["Encounter", "Trainer", "Town Map"].includes(
        header.singular
      )
    ) {
      showMessage({
        message: t("toasts.import.unavailable", {
          header: header.plural,
          defaultValue:
            `${header.plural} cannot currently be imported from TSV.`
        }),
        type: "warning",
        duration: 30000
      });
      return;
    }

    let imported: Record<string, string>[];

    try {
      const file = await selectTsvFile();
      if (!file) return;

      imported = parseTsv(await file.text()).filter(
        row => Boolean(row.id?.trim())
      );
    } catch (error) {
      handleError(error);
      return;
    }

    if (!imported.length) {
      showMessage({
        message: t("toasts.import.failed", {
          header: header.plural,
          defaultValue:
            "The selected TSV file contains no entries with an id column."
        }),
        type: "warning",
        duration: 25000
      });
      return;
    }

    if (
      !window.confirm(
        `Import ${imported.length} ${header.plural.toLowerCase()}?`
      )
    ) {
      return;
    }

    const targetFile = files[0];
    if (!targetFile) {
      showMessage({
        message:
          "No PBS file is available as the import destination.",
        type: "error",
        duration: 25000
      });
      return;
    }

    const creations: EditorTab<S>[] = [];
    const updates: Array<{
      index: number;
      imported: Record<string, string>;
    }> = [];

    for (const importedEntry of imported) {
      const openTabIndex = activeEntries.findIndex(
        entry => entry.selectedId === importedEntry.id
      );

      if (openTabIndex >= 0) {
        updates.push({
          index: openTabIndex,
          imported: importedEntry
        });
        continue;
      }

      const existing = allEntries
        .map(file => ({
          file: file.name,
          entry: file.data.entries.find(
            item => item.id === importedEntry.id
          )
        }))
        .find(match => match.entry);

      if (existing?.entry) {
        const merged = {
          ...structuredClone(existing.entry),
          ...structuredClone(importedEntry)
        } as PBSEditorEntry<S>;
        const tab = createNewEntry(
          existing.entry,
          existing.file,
          uuid(),
          true
        );

        creations.push({
          ...tab,
          data: merged,
          initData: structuredClone(existing.entry),
          selectedId: existing.entry.id,
          tabName: existing.entry.id
        });
        continue;
      }

      const newData = {
        ...blankEntry(),
        ...structuredClone(importedEntry)
      } as PBSEditorEntry<S>;
      const tab = createNewEntry(
        newData,
        targetFile,
        uuid(),
        true
      );

      creations.push({
        ...tab,
        initData: structuredClone(blankEntry()),
        selectedId: newData.id,
        ui: {
          ...tab.ui,
          overwrite: false
        }
      });
    }

    setActiveEntries(previous => {
      const next = [...previous];

      for (const update of updates) {
        const current = next[update.index];
        if (!current) continue;

        next[update.index] = {
          ...current,
          data: {
            ...current.data,
            ...structuredClone(update.imported)
          } as PBSEditorEntry<S>,
          ui: {
            ...current.ui,
            isImported: true
          }
        };
      }

      return [...next, ...creations];
    });

    const firstCreated = creations[0];
    if (firstCreated) setActiveUid(firstCreated.uid);

    const importedCount = updates.length + creations.length;
    showMessage({
      entryUid: firstCreated?.uid ?? activeUid,
      message: t("toasts.import.success", {
        amount: importedCount,
        header:
          importedCount === 1
            ? header.singular
            : header.plural,
        defaultValue:
          `Imported ${importedCount} ${normalizedHeader}.`
      }),
      type: "import",
      duration: 15000
    });
  }, [
    activeEntries,
    activeUid,
    allEntries,
    blankEntry,
    createNewEntry,
    files,
    handleError,
    header.plural,
    header.singular,
    setActiveEntries,
    setActiveUid,
    showMessage,
    t
  ]);

  const handleSaveAll = useCallback(async (): Promise<void> => {
    const dirtyEntries = getDirtyEntries();
    if (!dirtyEntries.length) return;

    for (const { entry } of dirtyEntries) {
      const duplicate = getDuplicateInfo(entry);
      if (!duplicate.isDuplicate) continue;

      showMessage({
        entryUid: entry.uid,
        message:
          duplicate.message ??
          `${header.singular} "${entry.data.id}" already exists.`,
        type: "error",
        duration: 25000
      });
      return;
    }

    setIsSavingAll(true);
    isSyncingAfterSaveRef.current = true;

    let savedCount = 0;

    try {
      for (const { index } of dirtyEntries) {
        if (!(await handleSave(index, false, true))) {
          showMessage({
            entryUid: activeUid,
            message: t("toasts.saveall.failed", {
              defaultValue: "Not all entries could be saved."
            }),
            type: "error",
            duration: 25000
          });
          return;
        }
        savedCount++;
      }

      showMessage({
        entryUid: activeUid,
        message: t("toasts.saveall.success", {
          amount: savedCount,
          header:
            savedCount === 1
              ? header.singular
              : header.plural,
          defaultValue:
            `Saved ${savedCount} ${
              savedCount === 1
                ? header.singular
                : header.plural
            }.`
        }),
        type: "save",
        duration: 15000
      });
    } finally {
      setIsSavingAll(false);
      isSyncingAfterSaveRef.current = false;
    }
  }, [
    activeUid,
    getDirtyEntries,
    getDuplicateInfo,
    handleSave,
    header.plural,
    header.singular,
    isSyncingAfterSaveRef,
    showMessage,
    t
  ]);

  return {
    isSavingAll,
    handleSave,
    handleDelete,
    handleImport,
    handleSaveAll
  };
}