import { abilitySchema } from "@/schemas/ability.schema";
import stringifyObjectMain from "./mainObject.stringifier";


export default function stringifyAbilitiesObject(abilitiesObject: any) {
  return stringifyObjectMain(abilitiesObject, abilitySchema)
}