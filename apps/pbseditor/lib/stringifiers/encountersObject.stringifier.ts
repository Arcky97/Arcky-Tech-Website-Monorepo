import type { Encounter } from "@/types/pbs/encounter.type";

export default function stringifyEncountersObject(
  encounter: Encounter 
): string[] {
  const newBlock: string[] = [];

  newBlock.push("#-------------------------------");

  newBlock.push(`[${encounter.id}]`);

  encounter.data.forEach(encounterType => {
    newBlock.push(encounterType.type);

    encounterType.slots.forEach(slot => {
      newBlock.push(`  ${slot}`);
    });
  });

  return newBlock;
}