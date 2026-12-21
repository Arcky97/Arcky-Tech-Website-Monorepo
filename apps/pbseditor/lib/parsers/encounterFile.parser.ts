import type { Encounter, EncounterType, EncounterParseResult } from "@/types/pbs/encounter.type";

export default function parseEncountersFile(
  content: string 
): EncounterParseResult {
  const lines = content.split(/\r?\n/);

  const entries: Encounter[] = [];

  let currentEntry: Encounter | null = null;
  let currentType: EncounterType | null = null;

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) return;

    const match = line.match(/^\[(\d{3})(?:,(\d+))?\]/);

    if (match) {
      if (currentEntry) {
        entries.push(currentEntry);
      }

      currentEntry = {
        id: match[2] 
          ? `${match[1]},${match[2] ?? "0"}` 
          : match[1],
        data: [],
        lines: {
          id: idx
        }
      };

      currentType = null;
      return;
    }

    if (!currentEntry) return;

    if (/^[A-Za-z]/.test(line)) {
      currentType = {
        type: line,
        slots: [],
        lines: {
          type: idx,
          slots: []
        }
      };

      if (currentEntry.lines.data === undefined) {
        currentEntry.lines.data = idx;
      }

      currentEntry.data.push(currentType);
    } else if (currentType) {
      currentType.slots.push(line);
      currentType.lines.slots.push(idx);
    }
  });

  if (currentEntry) {
    entries.push(currentEntry);
  }

  return {
    entries,
    lines
  }
}