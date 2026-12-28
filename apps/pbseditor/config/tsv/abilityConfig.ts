import { abilitySchema } from "@/schemas/ability.schema";

import type { PBSImportConfig } from "@/types/pbs/pbs-import.type";

export const abilityConfig = {
  schema: abilitySchema,
  required: ["name", "description"]
} as const satisfies PBSImportConfig<typeof abilitySchema>;