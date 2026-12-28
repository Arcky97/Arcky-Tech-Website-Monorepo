import { useCallback, useRef } from "react";

import { useEditorState } from "./useEditorState";
import { useEditorTabs } from "./useEditorTabs";
import { useEditorValidation } from "./useEditorValidation";
import { useEditorNavigation } from "./useEditorNavigation";
import { useEditorCommands } from "./useEditorCommands";

import { usePbsPersistence } from "../persistence/usePbsPersistence";

import type { 
  PBSSchema, 
  PBSParseResult, 
  PBSEditorEntry, 
  PBSStringifyEntry 
} from "@/types/pbs/pbs.type";

import type { 
  EditorConfigKey,
  EditorFieldKey,
  EditorHeader, 
  OtherFileConfig 
} from "@/types/editor/editor.type";

const EMPTY_CONFIG_KEYS: readonly EditorConfigKey[] = [];
const EMPTY_OTHER_FILES: OtherFileConfig[] = [];

import { PBSImportConfig } from "@/types/pbs/pbs-import.type";

interface EditorControllerOptions<S extends PBSSchema> {
  pbsType: string;

  header: EditorHeader;

  parser: (content: string) => PBSParseResult<S>;

  stringifier: (entry: PBSStringifyEntry<S>) => string[];

  blankEntry: () => PBSEditorEntry<S>;

  importConfig?: PBSImportConfig<S>;

  configKeys?: readonly EditorConfigKey[];
  
  otherFiles?: OtherFileConfig[];
}

export function useEditorController<S extends PBSSchema>({
  pbsType,
  header,
  parser,
  stringifier,
  blankEntry,
  importConfig,
  configKeys = EMPTY_CONFIG_KEYS,
  otherFiles = EMPTY_OTHER_FILES
}: EditorControllerOptions<S>){

  const isSyncingAfterSave = useRef(false);

  // Persistence
  const persistence = usePbsPersistence<S>({
    pbsType, 
    header,
    parser,
    stringifier,
    configKeys,
    otherFiles
  });

  // Tabs
  const tabs = useEditorTabs<S>({
    allEntries: persistence.allEntries,
    otherEntries: persistence.otherEntries,
    storageMode: persistence.storageMode
  });

  const clearWorkspace = useCallback(async () => {
    await persistence.clearWorkspace();
    tabs.resetTabs();
  }, [persistence.clearWorkspace, tabs.resetTabs]);

  // Editor State
  const state = useEditorState<S>({
    header,
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,
    allEntries: persistence.allEntries,
    setActiveUid: tabs.setActiveUid,
    setActiveEntries: tabs.setActiveEntries,
    blankEntry,
    otherEntries: persistence.otherEntries
  });

  // Editor Actions
  const editorActions = {
    onFileChange: (file: string) =>
      state.changeEntry(tabs.activeIndex, {
        type: "file",
        file
      }),

    onSelectChange: (id: string) =>
      state.changeEntry(tabs.activeIndex, {
        type: "select",
        id
      }),

    onFieldChange: <K extends keyof PBSEditorEntry<S>>(
      path: EditorFieldKey<S>,
      value: PBSEditorEntry<S>[K]
    ) => 
      state.changeEntry(tabs.activeIndex, {
        type: "field",
        path,
        value 
      }),

    onOverwrite: () =>
      state.changeEntry(tabs.activeIndex, {
        type: "overwrite"
      }),

    onNew: () => {
      state.changeEntry(tabs.activeIndex, {
        type: "new"
      });

      window.dispatchEvent(new CustomEvent("editor-new"));
    },

    onReset: () => {
      state.changeEntry(tabs.activeIndex, {
        type: "reset"
      });

      window.dispatchEvent(new CustomEvent("editor-reset"));
    }
  };

  // Navigation
  const navigation = useEditorNavigation<S>({
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,
    allEntries: persistence.allEntries,
    onSelectChange: editorActions.onSelectChange
  });

  // Validation
  const validation = useEditorValidation<S>({
    header,
    activeEntry: tabs.activeEntry,
    activeEntries: tabs.activeEntries,
    allEntries: persistence.allEntries,
    isEntryDirty: state.isEntryDirty,
    isSyncingAfterSave
  });

  // Commands
  const commands = useEditorCommands<S>({
    header,
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,
    allEntries: persistence.allEntries,
    files: persistence.files,
    otherEntries: persistence.otherEntries,
    pbsType,
    parser,
    setActiveUid: tabs.setActiveUid,
    setActiveEntries: tabs.setActiveEntries,
    createNewEntry: tabs.createNewEntry,
    saveEntry: persistence.saveEntry,
    saveEntries: persistence.saveEntries,
    deleteEntry: persistence.deleteEntry,
    getDirtyEntries: state.getDirtyEntries,
    getDuplicateInfo: validation.getDuplicateInfo,
    blankEntry,
    isSyncingAfterSave,
    importConfig
  });

  return {
    // Active Tabs
    activeIndex: tabs.activeIndex,
    activeEntry: tabs.activeEntry,
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,

    // Tabs
    files: persistence.files,
    allEntries: persistence.allEntries,

    otherEntries: persistence.otherEntries,
    configValues: persistence.configValues,

    // Validation
    entryState: validation.entryState,
    isEntryDirty: state.isEntryDirty,

    // Navigaion
    navigation: {
      handleNav: navigation.handleNav,
      state: navigation.navState
    },

    // Tabs
    setActiveUid: tabs.setActiveUid,
    setActiveEntries: tabs.setActiveEntries,
    createNewEntry: tabs.createNewEntry,

    // Actions
    editorActions,

    saveEntries: persistence.saveEntries,

    isLoading: persistence.isLoading,
    storageMode: persistence.storageMode,
    uploadFiles: persistence.uploadFiles,
    clearWorkspace,
    reloadEntries: persistence.reloadEntries,
    
    // Commands
    isSavingAll: commands.isSavingAll,
    pendingImport: commands.pendingImport,
    prepareImport: commands.prepareImport,
    prepareimportFromProject: commands.prepareImportFromProject,
    confirmImport: commands.confirmImport,
    cancelImport: commands.cancelImport,
    handleSave: commands.handleSave,
    handleSaveAll: commands.handleSaveAll,
    handleDelete: commands.handleDelete
  };
}