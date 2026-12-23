import { abilitySchema } from "@/schemas/ability.schema";
import { blankAbility } from "@/lib/blankEntries/abilityEntry.blank";

import type { PBSImportConfig } from "@/types/pbs/pbs-import.type";

export const abilityConfig = {
  schema: abilitySchema,
  required: ["name", "description"]
} as const satisfies PBSImportConfig<typeof abilitySchema>;