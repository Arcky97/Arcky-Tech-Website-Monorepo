import { PBSEntry, PBSParseResult, PBSSchema } from "@/types/pbs/pbs.type";

export default function parseFileMain<S extends PBSSchema>(
  content: string,
  schema: S
): PBSParseResult<S> {
  const lines = content.split(/\r?\n/);

  const entries: PBSEntry<S>[] = [];

  let current: PBSEntry<S> | null = null;

  lines.forEach((rawLine, idx) => {
    let line = rawLine.trim();

    if (!line || line.startsWith("#")) return;

    if (line.includes("#")) {
      line = line.split("#")[0].trim();
    }

    if (line.startsWith("[") && line.endsWith("]")) {
      if (current) {
        entries.push(current);
      }

      const fields = Object.fromEntries(
        Object.keys(schema).map((key) => [key, ""])
      ) as {
        [K in keyof S]: string;
      };

      current = {
        ...fields,
        id: line.slice(1, -1),
        other: "",
        lines: {
          id: idx,
        },
      } as PBSEntry<S>;

      return;
    }

    if (!current) return;

    const [key, ...rest] = line.split("=");

    const value = rest.join("=").trim();
    const lowerKey = key.trim().toLowerCase();

    let matched = false;

    for (const [field, pbsKey] of Object.entries(schema)) {
      if (pbsKey.toLowerCase() === lowerKey) {
        const entry = current as PBSEntry<S>;

        (entry as Record<string, unknown>)[field] = value;

        const entryLines: Partial<Record<keyof S, number>> = entry.lines;

        entryLines[field as keyof S] = idx;

        matched = true;
        break;
      }
    }

    if (!matched) {
      current.other += `${key.trim()} = ${value} \n`;
    }
  });

  if (current) {
    entries.push(current);
  }

  return {
    entries,
    lines,
  };
}