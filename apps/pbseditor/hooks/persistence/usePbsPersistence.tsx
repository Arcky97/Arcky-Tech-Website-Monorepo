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
  SaveEntriesResult
} from "@/types/editor/editor.type";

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

  // Save one entry
  const saveEntry = useCallback(
    async (
      id: string,
      entry: PBSEditorEntry<S>,
      file: string,
      overwrite: boolean
    ): Promise<SaveEntryResult<S>> => {
      const { entries, lines } = await loadFile(file);

      const updatedLines = [...lines];
      const newBlock = stringifier(entry);

      const index = entries.findIndex(
        existing => existing.id === id
      );

      if (overwrite) {
        if (index === -1) {
          throw new ToastError(
            `${header.singular} "${id}" was not found in "${file}".`
          );
        }

        const { startLine, endLine } = getStartAndEndIndex(
          entries,
          index,
          updatedLines
        );

        updatedLines.splice(
          startLine,
          endLine - startLine,
          ...newBlock
        );
      } else {
        updatedLines.push(...newBlock);
      }

      await storage.writeFile(
        file,
        updatedLines.join("\n")
      );

      const updated = await reloadEntries();

      const savedEntry = updated
        .find(item => item.name === file)
        ?.data.entries.find(item => item.id === entry.id);

      if (!savedEntry) {
        throw new ToastError(
          `Saved ${header.singular.toLowerCase()} "${entry.id}" could not be reloaded.`
        );
      }

      return {
        success: true,
        data: updated,
        savedEntry
      };
    },
    [
      loadFile,
      stringifier,
      storage,
      reloadEntries,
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

  const saveEntries = async (
    changes: SaveEntryInput<S>[]
  ): Promise<SaveEntriesResult<S>> => {
    // Batch save implementation
  }

  return {
    files,
    allEntries,
    otherEntries,
    configValues,

    isLoading,
    storageMode: storage.mode,

    loadFile,
    reloadEntries,
    saveEntry,
    deleteEntry,
    downloadFile: storage.downloadFile
  };
}