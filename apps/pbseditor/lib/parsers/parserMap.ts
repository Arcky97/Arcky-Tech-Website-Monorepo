import parseAbilitiesFile from "./abilitiesFile.parser";
import parseEncountersFile from "./encounterFile.parser";
import parseTownMapFile from "./townmapFile.parser";
import parseTrainersFile from "./trainersFile.parser";

export const parserMap = {
  abilities: parseAbilitiesFile,
  encounters: parseEncountersFile,
  town_map: parseTownMapFile,
  trainers: parseTrainersFile
}

export function getPBSParseType(type: string): string {
  return type === "pokemon_forms" ? "forms" : type;
}