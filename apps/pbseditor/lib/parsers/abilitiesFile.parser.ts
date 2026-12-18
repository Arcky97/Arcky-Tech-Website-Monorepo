import { abilitySchema } from "@/schemas/ability.schema";
import parseFileMain from "./main.parser";

export default function parseAbilitiesFile(content: string) {
  return parseFileMain(content, abilitySchema);
}