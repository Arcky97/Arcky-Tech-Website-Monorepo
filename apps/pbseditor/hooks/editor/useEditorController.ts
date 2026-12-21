import { useRef } from "react";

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
  EditorHeader, 
  OtherFileConfig 
} from "@/types/editor/editor.type";

interface EditorControllerOptions<S extends PBSSchema> {
  pbsType: string;

  header: EditorHeader;

  parser: (content: string) => PBSParseResult<S>;

  stringifier: (entry: PBSStringifyEntry<S>) => string[];

  blankEntry: () => PBSEditorEntry<S>;

  configKeys?: string[];
  
  otherFiles?: OtherFileConfig[];
}

export function useEditorController<S extends PBSSchema>({
  pbsType,
  header,
  parser,
  stringifier,
  blankEntry,
  configKeys = [],
  otherFiles = []
}: EditorControllerOptions<S>){

  const isSyncingAfterSaveRef = useRef(false);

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
    files: persistence.files,
    allEntries: persistence.allEntries,
    otherEntries: persistence.otherEntries
  });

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
    onFileChange: (file: string) => {
      if (tabs.activeIndex < 0) return;

      state.changeEntry(tabs.activeIndex, {
        type: "file",
        file
      });
    },

    onSelectChange: (id: string) => {
      if (tabs.activeIndex < 0) return;

      state.changeEntry(tabs.activeIndex, {
        type: "select",
        id
      });
    },

    onFieldChange: <K extends keyof PBSEditorEntry<S>>(
      path: K,
      value: PBSEditorEntry<S>[K]
    ) => {
      if (tabs.activeIndex < 0) return;

      state.changeEntry(tabs.activeIndex, {
        type: "field",
        path,
        value 
      });
    },

    onOverwrite: () => {
      if (tabs.activeIndex < 0) return;

      state.changeEntry(tabs.activeIndex, {
        type: "overwrite"
      });
    },

    onNew: () => {
      if (tabs.activeIndex < 0) return;

      state.changeEntry(tabs.activeIndex, {
        type: "new"
      });

      window.dispatchEvent(new CustomEvent("editor-new"));
    },

    onReset: () => {
      if (tabs.activeIndex < 0) return;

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
    isSyncingAfterSaveRef
  });

  // Commands
  const commands = useEditorCommands<S>({
    header,
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,
    allEntries: persistence.allEntries,
    files: persistence.files,
    setActiveUid: tabs.setActiveUid,
    setActiveEntries: tabs.setActiveEntries,
    createNewEntry: tabs.createNewEntry,
    blankEntry,
    isEntryDirty: state.isEntryDirty,
    saveEntry: persistence.saveEntry,
    deleteEntry: persistence.deleteEntry,
    getDirtyEntries: state.getDirtyEntries,
    getDuplicateInfo: validation.getDuplicateInfo,
    isSyncingAfterSaveRef
  });

  return {
    // Active Tabs
    activeIndex: tabs.activeIndex,
    activeEntry: tabs.activeEntry,
    activeUid: tabs.activeUid,
    activeEntries: tabs.activeEntries,

    // Tabs
    allEntries: persistence.allEntries,
    otherEntries: persistence.otherEntries,
    configValues: persistence.configValues,

    // Persistence
    isLoading: persistence.isLoading,
    storageMode: persistence.storageMode,
    downloadFile: persistence.downloadFile,

    // Validation
    entryState: validation.entryState,
    isEntryDirty: state.isEntryDirty,

    // Navigation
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

    // Commands
    isSavingAll: commands.isSavingAll,
    handleImport: commands.handleImport,
    handleSave: commands.handleSave,
    handleSaveAll: commands.handleSaveAll,
    handleDelete: commands.handleDelete
  };
}