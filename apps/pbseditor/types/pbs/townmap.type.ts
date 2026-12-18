export type TownMapPoint = {
  x: string;
  y: string;
  name: string;
  poi: string;
  flyMap: string;
  flyX: string;
  flyY: string;
  switch: string;
  graphic: string;

  lines: {
    point: number;
  };
};

export type TownMap = {
  id: string;
  name: string;
  fileName: string;
  points: TownMapPoint[];
  lines: {
    id: number;
    name?: number;
    fileName?: number;
  };
};

export type TownMapParseResult = {
  entries: TownMap[];
  lines: string[];
};