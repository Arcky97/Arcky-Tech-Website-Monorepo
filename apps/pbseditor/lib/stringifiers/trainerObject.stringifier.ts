import { trainerSchema } from "@/schemas/trainer.schema";
import stringifyObjectMain from "./mainObject.stringifier";

import type { Trainer } from "@/types/pbs/trainer.type";

const { pokemon: pokemonSchema, ...entrySchema } = trainerSchema;

export default function stringifyTrainersObject(
  trainer: Trainer 
): string[] {
  const result = stringifyObjectMain(trainer, entrySchema);

  trainer.party.forEach(pokemon => {
    result.push(`Pokemon = ${pokemon.species}`);

    for (const [field, pbsKey] of Object.entries(pokemonSchema)) {
      const value = pokemon[field as keyof typeof pokemonSchema];

      if (
        value === undefined || 
        value === null || 
        value === "" ||
        value === ",,,,,"
      ) {
        continue;
      }

      result.push(`    ${pbsKey} = ${value}`);
    }
  });

  return result;
}