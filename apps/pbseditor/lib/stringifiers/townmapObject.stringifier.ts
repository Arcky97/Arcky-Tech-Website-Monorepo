import { townMapSchema } from "@/schemas/townmap.schema";
import stringifyObjectMain from "./mainObject.stringifier";

import type { TownMap } from "@/types/pbs/townmap.type";

export default function stringifyTownMapsObject(
  townMap: TownMap,
  arckyRMPlugin: boolean = false
): string[] {
  const result = stringifyObjectMain(townMap, townMapSchema);

  townMap.points.forEach(point => {
    const newPoint = [
      point.x,
      point.y,
      point.name,
      point.poi,
      point.flyMap,
      point.flyX,
      point.flyY,
      point.switch
    ];

    if (arckyRMPlugin) {
      newPoint.push(point.graphic);
    }

    while (
      newPoint.length > 0 &&
      newPoint[newPoint.length - 1] === ""
    ) {
      newPoint.pop();
    }

    result.push(`Point = ${newPoint.join(",")}`);
  });

  return result;
}