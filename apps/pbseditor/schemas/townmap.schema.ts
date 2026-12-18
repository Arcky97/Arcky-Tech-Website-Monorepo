import type { PBSSchema } from "@/types/pbs/pbs.type";

export const townMapSchema = {
  name: "Name",
  fileName: "Filename"
} as const satisfies PBSSchema;