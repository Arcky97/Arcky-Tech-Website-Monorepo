import { PBSImportConfig, TSVImportReport, TSVRow } from "@/types/pbs/pbs-import.type";
import type { PBSSchema } from "@/types/pbs/pbs.type";


export default function validateTsvRows<S extends PBSSchema>(
  rows: TSVRow[],
  page: string,
  config: PBSImportConfig<S>
): TSVImportReport {
  const errors: TSVImportReport["errors"] = [];
  const entries: TSVRow[] = [];

  const allowedKeys = new Set<string>([
    "id",
    ...Object.keys(config.schema)
  ]);

  const seen = new Set<string>();

  let duplicates = 0;

  for (const [index, row] of rows.entries()) {
    const line = index + 2;
    const id = row.id?.trim().toUpperCase();

    if (!id) {
      errors.push({
        row: line,
        reason: "Missing ID"
      });
      continue;
    }

    if (seen.has(id)) {
      duplicates++;

      errors.push({
        row: line,
        reason: `Duplicate ID in file (${id})`
      });

      continue;
    }

    seen.add(id);

    const missingRequired = config.required.filter(
      key => !row[key]?.trim()
    );

    if (missingRequired.length > 0) {
      errors.push({
        row: line,
        reason: `Missing required fields: ${missingRequired.join(", ")}`
      });

      continue;
    }

    const unknownFields = Object.keys(row).filter(
      key => !allowedKeys.has(key)
    );

    const unknownRatio =
      unknownFields.length / Math.max(Object.keys(row).length, 1);

    if (unknownRatio > 0.5) {
      errors.push({
        row: line,
        reason: `Entry does not match ${page} schema.`
      });

      continue;
    }

    const entry: TSVRow = {id };

    for (const [key, value] of Object.entries(row)) {
      if (key === "id") continue;

      if (allowedKeys.has(key)) {
        entry[key] = value;
      }
    }

    if (unknownFields.length > 0) {
      entry.other = unknownFields
        .map(key => `${key}=${row[key]}`)
        .join("\n");
    }

    entries.push(entry);
  }

  return {
    total: rows.length,
    valid: entries.length,
    invalid: errors.length,
    duplicates,
    entries,
    errors 
  };
}