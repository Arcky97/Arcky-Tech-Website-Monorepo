"use client";

import { useCallback, useEffect, useState } from "react";

import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { usePbsStorage } from "@/hooks/editor/usePBSStorage";

import { ToastError } from "@/lib/ToastError";

import { parserMap, getPBSParseType } from "@/lib/parsers/parserMap";

import getStartAndEndIndex from "@/utils/getStartAndEndIndex";

import type {
  PBSSchema,
  PBSEditorEntry,
  PBSParseResult,
  PBSStringifyEntry
} from "@/types/pbs/pbs.type";

import type {
  EditorHeader,
  EditorFileData,
  EditorOtherEntries,
  OtherFileConfig,
  SaveEntryResult,
  DeleteEntryResult,
  EditorConfigKey,
  SaveEntryInput,
  SaveEntriesResult,
  SavedEntry
} from "@/types/editor/editor.type";
import { PBSSaveError } from "@/lib/errors/PBSSaveError";
import { importWorkspaceFiles } from "@/services/pbsWorkspaceService";

interface UsePbsPersistenceOptions<S extends PBSSchema> {
  pbsType: string;
  header: EditorHeader;

  parser: (content: string) => PBSParseResult<S>;

  stringifier: (entry: PBSStringifyEntry<S>) => string[];

  configKeys?: readonly EditorConfigKey[];
  otherFiles?: OtherFileConfig[];
}

export function usePbsPersistence<S extends PBSSchema>({
  pbsType,
  header,
  parser,
  stringifier,
  configKeys = [],
  otherFiles = []
}: UsePbsPersistenceOptions<S>) {

  const storage = usePbsStorage();

  const { config } = usePBSConfig();

  const [files, setFiles] = useState<string[]>([]);

  const [allEntries, setAllEntries] =
    useState<EditorFileData<S>[]>([]);

  const [otherEntries, setOtherEntries] =
    useState<EditorOtherEntries>({});

  const [configValues, setConfigValues] =
    useState<Record<string, unknown>>({});

  const [isLoading, setIsLoading] = useState(true);

  // Load one PBS file
  const loadFile = useCallback(
    async (file: string): Promise<PBSParseResult<S>> => {
      const content = await storage.readFile(file);

      return parser(content);
    },
    [storage, parser]
  );

  // Reload primary PBS entries
  const reloadEntries = useCallback(
    async (): Promise<EditorFileData<S>[]> => {
      const fileNames = await storage.listFiles(pbsType);

      const loaded = await Promise.all(
        fileNames.map(async (file): Promise<EditorFileData<S>> => ({
          name: file,
          data: await loadFile(file)
        }))
      );

      setFiles(fileNames);
      setAllEntries(loaded);

      return loaded;
    },
    [storage, pbsType, loadFile]
  );

  // Load related PBS entries
  const loadOtherEntries = useCallback(async () => {
    const result: EditorOtherEntries = {};

    for (const { name, key } of otherFiles) {
      if (name === "townMapGraphics") {
        // Graphics will be handled separately.
        continue;
      }

      const parserType = getPBSParseType(name);

      const relatedParser = 
        parserMap[parserType as keyof typeof parserMap];

      if (!relatedParser) {
        throw new ToastError(
          `No parser registered for PBS type "${name}".`
        );
      }

      const relatedFiles = await storage.listFiles(name);

      const values: unknown[] = [];

      for (const file of relatedFiles) {
        const content = await storage.readFile(file);
        const parsed = relatedParser(content);

        if (!key) {
          values.push(...parsed.entries);
          continue;
        }

        for (const entry of parsed.entries) {
          if (Array.isArray(key)) {
            const selected: Record<string, unknown> = {};

            for (const field of key) {
              selected[field] = (entry as Record<string, unknown>)[field];
            }

            values.push(selected);
          } else {
            values.push(
              (entry as Record<string, unknown>)[key]
            );
          }
        }
      }

      result[name] = values;
    }

    setOtherEntries(result);

    return result;
  }, [otherFiles, storage]);

  const uploadFiles = useCallback(
    async (uploadedFiles: FileList): Promise<EditorFileData<S>[]> => {
      await importWorkspaceFiles(uploadedFiles);
      return await reloadEntries();
    }, [
      reloadEntries
    ]
  );
  // Load configuration values
  const loadConfigValues = useCallback(
    (relatedEntries: EditorOtherEntries) => {
      const values: Record<string, unknown> = {};

      for (const key of configKeys) {
        if (key === "itemFlags") {
          const flings = Array.from(
            { length: 20 },
            (_, i) => `Fling_${(i + 1) * 5}`
          );

          const types = relatedEntries.types;

          const naturalGifts = Array.isArray(types)
            ? types.flatMap(type =>
                Array.from(
                  { length: 20 },
                  (_, i) => `NaturalGift_${type}_${(i + 1) * 5}`
                )
              )
            : [];

          const configuredFlags =
            (config as unknown as Record<string, unknown>)[key];

          const itemFlags = Array.isArray(configuredFlags)
            ? configuredFlags.filter(
                flag =>
                  flag !== "Fling" &&
                  flag !== "NaturalGift"
              )
            : [];

          values[key] = [
            ...itemFlags,
            ...flings,
            ...naturalGifts
          ];

          continue;
        }

        const configuredValue =
          (config as unknown as Record<string, unknown>)[key];

        values[key] =
          configuredValue ??
          ([
            "arckyRMPlugin",
            "arckyPMPlugin",
            "noTypeLimit"
          ].includes(key)
            ? false
            : []);
      }

      setConfigValues(values);
    },
    [config, configKeys]
  );

  const clearWorkspace = useCallback(
    async (): Promise<EditorFileData<S>[]> => {
      await storage.clearWorkspace();

      const relatedEntries = await loadOtherEntries();
      loadConfigValues(relatedEntries);

      return await reloadEntries();
    },
    [storage, loadOtherEntries, loadConfigValues, reloadEntries]
  );

  // Initial loading
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);

      try {
        const relatedEntries = await loadOtherEntries();

        loadConfigValues(relatedEntries);

        await reloadEntries();
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load PBS data:", error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [loadOtherEntries, loadConfigValues, reloadEntries]);

  const saveEntries = useCallback(
    async (
      changes: SaveEntryInput<S>[]
    ): Promise<SaveEntriesResult<S>> => {
      if (!changes.length) {
        return {
          success: true,
          data: allEntries,
          savedEntries: [],
          modifiedFiles: []
        };
      }

      // Group changes by file
      const grouped = new Map<string, SaveEntryInput<S>[]>();

      for (const change of changes) {
        const group = grouped.get(change.file) ?? [];

        group.push(change);
        grouped.set(change.file, group);
      }

      // Prepare all modified files before writing anything
      const preparedFiles = new Map<string, string>();

      // Keep track of the expected saved entries
      const expectedEntries = new Map<string, {
        file: string;
        id: string;
      }>();

      // Read all PBS files to validate IDs globally
      const currentFiles = await storage.listFiles(pbsType);

      const currentData = await Promise.all(
        currentFiles.map(async file => ({
          name: file,
          data: await loadFile(file)
        }))
      );

      // Build a set of existing IDs and their original locations
      const existingIds = new Map<string, {
        file: string;
        line: number;
      }>();

      for (const file of currentData) {
        for (const entry of file.data.entries) {
          existingIds.set(entry.id, {
            file: file.name,
            line: entry.lines.id
          });
        }
      }

      // Validate all changes
      const batchIds = new Set<string>();

      for (const change of changes) {
        const newId = change.entry.id.trim();

        if (!newId) {
          throw new ToastError(
            "Cannot save a PBS entry without an ID."
          );
        }

        if (batchIds.has(newId)) {
          throw new ToastError(
            `Duplicate PBS entry ID"${newId}" in save batch.`
          );
        }

        batchIds.add(newId);

        const existing = existingIds.get(newId);

        if (existing) {
          const isSameEntry =
            change.overwrite &&
            existing.file === change.file &&
            existing.line === change.entry.lines.id;

          if (!isSameEntry) {
            throw new ToastError(
              `PBS entry ID "${newId}" already exists in "${existing.file}".`
            );
          }
        }

        expectedEntries.set(change.uid, {
          file: change.file,
          id: newId
        });
      }

      // Prepare updated file contents
      for (const [file, fileChanges] of grouped) {
        const parsed = currentData.find(
          item => item.name === file
        )?.data;

        if (!parsed) {
          throw new ToastError(
            `PBS file "${file}" could not be loaded.`
          );
        }

        const updatedLines = [...parsed.lines];

        const replacements: Array<{
          startLine: number;
          endLine: number;
          block: string[]
        }> = [];

        const additions: string[][] = [];

        for (const change of fileChanges) {
          const block = stringifier(change.entry);

          if (change.overwrite) {
            const index = parsed.entries.findIndex(
              entry => entry.id === change.id
            );

            if (index === -1) {
              throw new ToastError(
                `${header.singular} "${change.id}" was not found in "${file}".`
              );
            }

            const { startLine, endLine } =
              getStartAndEndIndex(
                parsed.entries,
                index,
                parsed.lines
              );

            replacements.push({
              startLine,
              endLine,
              block
            });
          } else {
            additions.push(block);
          }
        }

        // Replace from bottom to top
        replacements.sort(
          (a, b) => b.startLine - a.startLine
        );

        for (const replacement of replacements) {
          updatedLines.splice(
            replacement.startLine,
            replacement.endLine - replacement.startLine,
            ...replacement.block
          );
        }

        // Append new entries
        for (const block of additions) {
          updatedLines.push(...block);
        }

        preparedFiles.set(
          file,
          updatedLines.join("\n")
        );
      }

      // Validate final IDs after all changes
      const finalIds = new Set<string>();

      for (const file of currentData) {
        const content = preparedFiles.get(file.name);

        const entries = content
          ? parser(content).entries 
          : file.data.entries;

        for (const entry of entries) {
          if (finalIds.has(entry.id)) {
            throw new ToastError(
              `Duplicate PBS entry "${entry.id}" detected after saving.`
            );
          }

          finalIds.add(entry.id);
        }
      }

      // Commit prepared files
      const modifiedFiles: string[] = [];

      for (const [file, content] of preparedFiles) {
        try {
          await storage.writeFile(file, content);
          modifiedFiles.push(file);
        } catch (error) {
          throw new PBSSaveError(
            `Failed to save "${file}". ${
              modifiedFiles.length
                ? `Already saved: ${modifiedFiles.join(", ")}.`
                : "No files were saved."
            }`,
            modifiedFiles,
            file
          );
        }
      }

      // Reload and synchronize
      const updated = await reloadEntries();

      const savedEntries: SavedEntry<S>[] = [];

      for (const [uid, expected] of expectedEntries) {
        const saved = updated 
          .find(file => file.name === expected.file)
          ?.data.entries.find(
            entry => entry.id === expected.id
          );
        
        if (!saved) {
          throw new ToastError(
            `Saved entry "${expected.id}" could not be reloaded.`
          );
        }

        savedEntries.push({
          uid,
          file: expected.file,
          entry: saved
        });
      }

      return {
        success: true,
        data: updated,
        savedEntries,
        modifiedFiles
      };
    },
    [
      allEntries,
      storage,
      pbsType,
      loadFile,
      stringifier,
      reloadEntries,
      header
    ]
  );

  const saveEntry = useCallback(
    async (
      id: string,
      entry: PBSEditorEntry<S>,
      file: string,
      overwrite: boolean
    ): Promise<SaveEntryResult<S>> => {
      const result = await saveEntries([
        {
          uid: crypto.randomUUID(),
          id,
          entry,
          file,
          overwrite
        }
      ]);

      const savedEntry = result.savedEntries[0]?.entry;

      if (!savedEntry) {
        throw new ToastError(
          `Saved ${header.singular.toLowerCase()} "${entry.id}" could not be reloaded.`
        );
      }

      return {
        success: true,
        data: result.data,
        savedEntry
      };
    },
    [
      saveEntries,
      header
    ]
  );

  // Delete one entry
  const deleteEntry = useCallback(
    async (
      id: string,
      file: string
    ): Promise<DeleteEntryResult<S>> => {
      const { entries, lines } = await loadFile(file);

      const index = entries.findIndex(
        existing => existing.id === id
      );

      if (index === -1) {
        throw new ToastError(
          `${header.singular} "${id}" was not found in "${file}".`
        );
      }

      const { startLine, endLine } = getStartAndEndIndex(
        entries,
        index,
        lines
      );

      const updatedLines = [...lines];

      updatedLines.splice(
        startLine,
        endLine - startLine
      );

      await storage.writeFile(
        file,
        updatedLines.join("\n")
      );

      const updated = await reloadEntries();

      return {
        success: true,
        data: updated
      };
    },
    [loadFile, storage, reloadEntries, header]
  );

  return {
    files,
    allEntries,
    otherEntries,
    configValues,

    isLoading,
    storageMode: storage.mode,

    uploadFiles,
    clearWorkspace,
    loadFile,
    reloadEntries,
    saveEntry,
    saveEntries,
    deleteEntry,
    downloadFile: storage.downloadFile
  };
}