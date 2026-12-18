export type EncounterType = {
  type: string;
  slots: string[];
  lines: {
    type: number;
    slots: number[];
  };
};

export type Encounter = {
  id: string;
  data: EncounterType[];
  lines: {
    id: number;
    data?: number;
  };
};

export type EncounterParseResult = {
  entries: Encounter[];
  lines: string[];
};