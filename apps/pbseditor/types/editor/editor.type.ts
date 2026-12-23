import type {
  PBSSchema,
  PBSEditorEntry,
  PBSParseResult,
  PBSEntry
} from "@/types/pbs/pbs.type";
import { PBSCustomDefinitions, PBSProjectConfig, PBSUserPreferences } from "../pbsConfig";

export interface EditorHeader {
  singular: string;
  plural: string;
}

export interface OtherFileConfig {
  name: string;
  key?: string | string[];
}

export interface EditorTabUI {
  isImported : boolean;
  overwrite: boolean;
  pendingChanges: string[];
}

export interface EditorTab<S extends PBSSchema> {
  uid: string;
  tabName: string;

  data: PBSEditorEntry<S>;
  initData: PBSEditorEntry<S>;

  selectedId: string;

  file: string;

  ui: EditorTabUI;
}

export interface EditorFileData<S extends PBSSchema> {
  name: string;
  data: PBSParseResult<S>;
}

export interface EditorOtherEntries {
  map_metadata?: {
    id: string;
    name: string;
  }[];

  [key: string]: unknown;
}

export interface SaveEntryResult<S extends PBSSchema> {
  success: true;
  data: EditorFileData<S>[];
  savedEntry: PBSEditorEntry<S>;
}

export interface DeleteEntryResult<S extends PBSSchema> {
  success: true;
  data: EditorFileData<S>[];
}

export type EditorConfigKey =
  | keyof PBSUserPreferences
  | keyof PBSProjectConfig
  | keyof PBSCustomDefinitions;

export type EditorFieldKey<S extends PBSSchema> =
  keyof Omit<PBSEditorEntry<S>, "lines">;

export type EditorAction<S extends PBSSchema> =
  | {
      type: "field";
      path: EditorFieldKey<S>;
      value: string;
    }
  | {
      type: "file";
      file: string;
    }
  | {
      type: "select";
      id: string;
    }
  | {
      type: "overwrite";
    }
  | {
      type: "new";
    }
  | {
      type: "reset";
    };

export interface EditorEntryState {
  overwrite: boolean;
  new: boolean;
  import: boolean;
  save: boolean;
  saveAll: boolean;
  reset: boolean;
  delete: boolean;
}

export interface EditorDuplicateInfo {
  isDuplicate: boolean;
  message?: string;
}

export type EditorNavAction =
  | "first"
  | "previous"
  | "next"
  | "last";

export type EditorNavState = Record<EditorNavAction, boolean>;

export interface DuplicateEntryResult {
  isDuplicate: boolean;
}

export interface SaveEntryInput<S extends PBSSchema> {
  uid: string;
  id: string;
  entry: PBSEditorEntry<S>;
  file: string;
  overwrite: boolean;
}

export interface SavedEntry<S extends PBSSchema> {
  uid: string;
  file: string;
  entry: PBSEntry<S>;
}

export interface SaveEntriesResult<S extends PBSSchema> {
  success: true;
  data: EditorFileData<S>[];
  savedEntries: SavedEntry<S>[];
  modifiedFiles: string[];
}