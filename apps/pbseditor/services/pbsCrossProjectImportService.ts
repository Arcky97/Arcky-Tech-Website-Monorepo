import { getPBSDirectory } from "./pbsProjectService";
import filterPBSFiles from "@/utils/filterPBSFiles";
import validateTsvRows from "@/lib/tsv/validateTSVRows";
import { ToastError } from "@/lib/ToastError";

import type { PBSSchema, PBSParseResult } from "@/types/pbs/pbs.type";
import type { PBSImportConfig, TSVImportResult, TSVRow } from "@/types/pbs/pbs-import.type";

export async function importFromProject<S extends PBSSchema>(
  sourceProjectId: string,
  pbsType: string,
  page: string,
  parser: (content: string) => PBSParseResult<S>,
  config: PBSImportConfig<S>
): Promise<TSVImportResult> {
  const directory = await getPBSDirectory(sourceProjectId);

  const fileNames: string[] = [];

  for await (const [name, handle] of directory.entries()) {
    if (handle.kind === "file") fileNames.push(name);
  }

  const relevantFiles = filterPBSFiles(fileNames, pbsType);

  if (relevantFiles.length === 0) {
    throw new ToastError(`No "${pbsType}" files were found in the selected project.`);
  }

  const rows: TSVRow[] = [];

  for (const fileName of relevantFiles) {
    const fileHandle = await directory.getFileHandle(fileName);
    const file = await fileHandle.getFile();
    const content = await file.text();
    const parsed = parser(content);

    for (const entry of parsed.entries) {
      const { lines: _lines, ...rest } = entry;
      rows.push(rest as unknown as TSVRow);
    }
  }

  const report = validateTsvRows(rows, page, config);

  return {
    fileName: relevantFiles.join(", "),
    report
  }
}