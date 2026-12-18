export type PBSSchema = Readonly<Record<string, string>>;

// [k in keyof S]: string; means that typescript automatically takes over the PBS Schema specific fields for each PBS type.
export type PBSStringifyEntry<S extends PBSSchema> = {
  id: string;
  other?: string;
  lines: {
    id: number;
  } & Partial<Record<keyof S, number>>;
} & {
  [K in keyof S]: string;
};

export type PBSEntry<S extends PBSSchema> =
  PBSStringifyEntry<S> & {
    other: string;
  };

export type PBSParseResult<S extends PBSSchema> = {
  entries: PBSEntry<S>[];
  lines: string[];
};