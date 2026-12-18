import { PBSSchema, PBSStringifyEntry } from "@/types/pbs/pbs.type";

export default function stringifyObjectMain<S extends PBSSchema>(
  entry: PBSStringifyEntry<S>,
  schema: S
): string[] {
  const newBlock: string[] = [];

  newBlock.push("#-------------------------------");

  newBlock.push(`[${entry.id}]`);

  for (const [field, pbsKey] of Object.entries(schema)) {
    const value = entry[field as keyof S];

    if (value === undefined || value === null || value === "") {
      continue;
    }

    newBlock.push(`${pbsKey} = ${value}`);
  }

  if (entry.other) {
    newBlock.push(
      entry.other
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    );
  }

  return newBlock;
}