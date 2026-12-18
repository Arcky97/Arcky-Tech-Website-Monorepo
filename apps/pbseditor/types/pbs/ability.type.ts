import { abilitySchema } from "@/schemas/ability.schema";
import type { PBSEntry } from "@/types/pbs/pbs.type";

export type Ability = PBSEntry<typeof abilitySchema>;