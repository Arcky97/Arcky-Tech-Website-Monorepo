import { abilitySchema } from "@/schemas/ability.schema";
import stringifyObjectMain from "./mainObject.stringifier";

import type { Ability } from "@/types/pbs/ability.type";

export default function stringifyAbilitiesObject(ability: Ability): string[] {
  return stringifyObjectMain(ability, abilitySchema);
}