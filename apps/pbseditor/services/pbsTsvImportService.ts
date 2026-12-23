import { parse } from "csv-parse/sync";

import validateTsvRows from "@/lib/tsv/validateTSVRows";

import { PBSSchema } from "@/types/pbs/pbs.type";

import type {
  PBSImportConfig,
  TSVRow,
  TSVImportResult
} from "@/types/pbs/pbs-import.type";

export async function importTsvFile<S extends PBSSchema>(
  file: File,
  page: string,
  config: PBSImportConfig<S>
): Promise<TSVImportResult> {
  const content = await file.text();

  const rows = parse(content, {
    delimiter: "\t",
    columns: true,
    skip_empty_lines: true,
    trim: true
  }) as TSVRow[];

  const report = validateTsvRows(
    rows,
    page,
    config
  );

  return {
    fileName: file.name,
    report
  }
}