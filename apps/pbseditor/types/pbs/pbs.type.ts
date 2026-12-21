export type PBSSchema = Readonly<Record<string, string>>;

export type PBSEntryFields<S extends PBSSchema> = {
  id: string;
  other?: string;
} & {
  [K in keyof S]: string;
};

export type PBSLineInfo<S extends PBSSchema> = {
  id: number;
} & Partial<Record<keyof S, number>>;

// Een bestaande, geparste PBS-entry
export type PBSEntry<S extends PBSSchema> =
  PBSEntryFields<S> & {
    lines: PBSLineInfo<S>;
  };

// Een entry die in de editor bewerkt wordt
export type PBSEditorEntry<S extends PBSSchema> =
  PBSEntryFields<S> & {
    lines: Partial<PBSLineInfo<S>>;
  };

// Een entry die naar een PBS-bestand geschreven kan worden
export type PBSStringifyEntry<S extends PBSSchema> =
  PBSEditorEntry<S>;

// Resultaat van een parser
export type PBSParseResult<S extends PBSSchema> = {
  entries: PBSEntry<S>[];
  lines: string[];
};