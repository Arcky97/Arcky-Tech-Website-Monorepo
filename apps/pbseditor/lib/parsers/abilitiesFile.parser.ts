import { abilitySchema } from "@/schemas/ability.schema";
import parseFileMain from "./main.parser";


export default function parseAbilitiesFile(content: any) {
  return parseFileMain(content, abilitySchema);
}