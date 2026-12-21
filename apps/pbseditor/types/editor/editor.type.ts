import type {
  PBSSchema,
  PBSEditorEntry,
  PBSParseResult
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