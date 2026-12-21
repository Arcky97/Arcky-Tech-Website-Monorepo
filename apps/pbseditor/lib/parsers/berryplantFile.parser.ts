import { berryplantSchema } from "@/schemas/berryplant.schema";
import parseFileMain from "./main.parser";

export default function parseBerryplantsFile(content: string) {
  return parseFileMain(content, berryplantSchema);
}