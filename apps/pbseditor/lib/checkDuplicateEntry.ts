import type {
  PBSSchema,
  PBSEditorEntry
} from "@/types/pbs/pbs.type";

import type {
  DuplicateEntryResult,
  EditorFileData 
} from "@/types/editor/editor.type";

export default function checkDuplicateEntry<S extends PBSSchema>(
  files: EditorFileData<S>[],
  updatedEntry: PBSEditorEntry<S>,
  overwrite: boolean,
  currentFile: string 
): DuplicateEntryResult {
  const updatedId = updatedEntry.id.trim();

  if (!updatedId) {
    return { isDuplicate: false };
  }

  const isNewEntry =
    typeof updatedEntry.lines.id !== "number";

  const isDuplicate = files.some(file => {
    return file.data.entries.some(entry => {
      if (entry.id !== updatedId) {
        return false;
      }

      // The original entry may keep its ID when overwriting.
      if (
        file.name === currentFile &&
        !isNewEntry &&
        overwrite 
      ) {
        return entry.lines.id !== updatedEntry.lines.id;
      }

      return true;
    });
  });

  return { isDuplicate };
}