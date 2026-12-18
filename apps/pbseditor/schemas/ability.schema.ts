import { PBSSchema } from "@/types/pbs/pbs.type";

export const abilitySchema = {
  name: "Name",
  description: "Description",
  flags: "Flags"
} as const satisfies PBSSchema;

//With as const satisfies PBSSchema we keep the exact keys and values, while Typescript checks if the object is a valid Schema.