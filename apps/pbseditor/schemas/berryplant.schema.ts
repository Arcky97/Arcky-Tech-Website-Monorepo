import { PBSSchema } from "@/types/pbs/pbs.type";

export const berryplantSchema = {
  hoursPerStage: "HoursPerStage",
  dryingPerHour: "DryingPerHour",
  yield: "Yield"
} as const satisfies PBSSchema;