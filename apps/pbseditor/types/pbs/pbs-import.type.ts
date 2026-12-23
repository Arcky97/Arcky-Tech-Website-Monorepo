import type {
  PBSSchema
} from "@/types/pbs/pbs.type";

export interface PBSImportConfig<S extends PBSSchema> {
  schema: S;
  required: readonly Extract<keyof S, string>[];
}

export interface TSVImportError {
  row: number;
  reason: string;
}

export type TSVRow = Record<string, string>;

export interface TSVImportReport {
  total: number;
  valid: number;
  invalid: number;
  duplicates: number;

  entries: TSVRow[];
  errors: TSVImportError[];
}

export interface TSVImportResult {
  fileName: string;
  report: TSVImportReport;
}