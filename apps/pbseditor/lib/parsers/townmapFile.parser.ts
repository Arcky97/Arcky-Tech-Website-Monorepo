import { townMapSchema } from "@/schemas/townmap.schema";

import type { TownMap, TownMapPoint, TownMapParseResult } from "@/types/pbs/townmap.type";

export default function parseTownMapFile(
  content: string
): TownMapParseResult {
  const lines = content.split(/\r?\n/);

  const entries: TownMap[] = [];

  let currentEntry: TownMap | null = null;
  let currentPoint: TownMapPoint | null = null;

  for (const [idx, rawLine] of lines.entries()) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) continue;

    const match = line.match(/^\[(\d+)\]/);

    if (match) {
      if (currentEntry) {
        if (currentPoint) {
          currentEntry.points.push(currentPoint);
        }

        entries.push(currentEntry);
      }

      currentEntry = {
        id: match[1],
        name: "",
        fileName: "",
        points: [],
        lines: {
          id: idx,
        },
      };

      currentPoint = null;
      continue;
    }

    if (!currentEntry) continue;

    if (line.startsWith("Point =")) {
      if (currentPoint) {
        currentEntry.points.push(currentPoint);
      }

      const pointData = line
        .replace("Point =", "")
        .trim()
        .split(",");

      currentPoint = {
        x: pointData[0] ?? "",
        y: pointData[1] ?? "",
        name: pointData[2] ?? "",
        poi: pointData[3] ?? "",
        flyMap: pointData[4] ?? "",
        flyX: pointData[5] ?? "",
        flyY: pointData[6] ?? "",
        switch: pointData[7] ?? "",
        graphic: pointData[8] ?? "",

        lines: {
          point: idx,
        },
      };

      continue;
    }

    if (!currentPoint && line.includes("=")) {
      const [key, ...rest] = line.split("=");

      const value = rest.join("=").trim();
      const lowerKey = key.trim().toLowerCase();

      for (const [field, pbsKey] of Object.entries(townMapSchema)) {
        if (pbsKey.toLowerCase() === lowerKey) {
          const entry = currentEntry as TownMap;

          (entry as unknown as Record<string, unknown>)[field] = value;

          const entryLines: Partial<
            Record<keyof typeof townMapSchema, number>
          > = entry.lines;

          entryLines[field as keyof typeof townMapSchema] = idx;

          break;
        }
      }
    }
  }

  if (currentEntry) {
    if (currentPoint) {
      currentEntry.points.push(currentPoint);
    }

    entries.push(currentEntry);
  }

  return {
    entries,
    lines,
  };
}