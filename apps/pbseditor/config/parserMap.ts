import parseAbilitiesFile from "@/lib/parsers/abilitiesFile.parser";
import parseBerryplantsFile from "@/lib/parsers/berryplantFile.parser";
import parseEncountersFile from "@/lib/parsers/encounterFile.parser";

export const parserMap = {
  abilities: parseAbilitiesFile,
  berry_plants: parseBerryplantsFile,
  encounters: parseEncountersFile,
}