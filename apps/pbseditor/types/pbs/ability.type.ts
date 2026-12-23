import { abilitySchema } from "@/schemas/ability.schema";
import type { PBSEntry, PBSStringifyEntry } from "@/types/pbs/pbs.type";

export type Ability = PBSStringifyEntry<typeof abilitySchema>;