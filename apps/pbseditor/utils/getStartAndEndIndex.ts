import type {
  PBSEntry,
  PBSSchema
} from "@/types/pbs/pbs.type";

export default function getStartAndEndIndex<S extends PBSSchema>(
  entries: PBSEntry<S>[],
  idx: number,
  lines: string[]
) {
  if (idx < 0 || idx >= entries.length) {
    throw new RangeError(`Entry index ${idx} is out of range.`);
  }

  let startLine = entries[idx].lines.id;
  for (let i = startLine - 1; i >= 0; i--) {
    if (lines[i].trim().startsWith("#-------------------------------")) {
      startLine = i;
      break;
    }
    if (lines[i].trim().startsWith("[") && i < startLine) {
      break;
    }
  }

  let endLine = lines.length;
  for (let i = entries[idx].lines.id + 1; i < lines.length; i++) {
    if (
      lines[i].trim().startsWith("#-------------------------------") ||
      lines[i].trim().startsWith("[")
    ) {
      endLine = i;
      break;
    }
  }

  return { startLine, endLine };
}