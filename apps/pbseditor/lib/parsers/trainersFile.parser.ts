import { trainerSchema } from "@/schemas/trainer.schema";

import type { Trainer, TrainerPokemon, TrainerParseResult } from "@/types/pbs/trainer.type";

const { pokemon: pokemonSchema, ...entrySchema } = trainerSchema;

export default function parseTrainersFile(
  content: string 
): TrainerParseResult {
  const lines = content.split(/\r?\n/);
  
  const entries: Trainer[] = []

  let currentEntry: Trainer | null = null;
  let currentPokemon: TrainerPokemon | null = null;

  for (const [idx, rawLine] of lines.entries()) {
    let line = rawLine.trim();

    if (!line || line.startsWith("#")) continue;

    if (line.includes("#")) {
      line = line.split("#")[0].trim();
    }

    if (!line) continue;

    // New Trainer
    if (line.startsWith("[") && line.endsWith("]")) {
      if (currentEntry) {
        if (currentPokemon) {
          currentEntry.party.push(currentPokemon);
        }

        entries.push(currentEntry);
      }

      const fields = Object.fromEntries(
        Object.keys(entrySchema).map(key => [key, ""])
      ) as {
        [K in keyof typeof entrySchema]: string;
      };

      currentEntry = {
        ...fields,
        id: line.slice(1, -1),
        party: [],
        other: "",
        lines: {
          id: idx 
        }
      };

      currentPokemon = null;
      continue;
    }

    if (!currentEntry) continue;

    // New Pokemon
    if (line.startsWith("Pokemon =")) {
      if (currentPokemon) {
        currentEntry.party.push(currentPokemon);
      }

      const fields = Object.fromEntries(
        Object.keys(pokemonSchema).map(key => [key, ""])
      ) as {
        [K in keyof typeof pokemonSchema]: string;
      };

      currentPokemon = {
        ...fields,
        species: line.replace("Pokemon =", "").trim(),
        lines: {
          species: idx
        }
      };

      continue;
    }

    if (!line.includes("=")) continue;

    const [key, ...rest] = line.split("=");

    const value = rest.join("=").trim();
    const lowerKey = key.trim().toLowerCase();

    // Pokemon properties
    if (currentPokemon) {
      for (const [field, pbsKey] of Object.entries(pokemonSchema)) {
        if (pbsKey.toLowerCase() === lowerKey) {
          const pokemon = currentPokemon as TrainerPokemon;

          (pokemon as unknown as Record<string, unknown>)[field] = value;

          const pokemonLines: Partial<
            Record<keyof typeof pokemonSchema, number> 
          > = pokemon.lines;

          pokemonLines[field as keyof typeof pokemonSchema] = idx;

          break;
        }
      }

      continue;
    }

    // Trainer properties
    let matched = false;

    for (const [field, pbsKey] of Object.entries(entrySchema)) {
      if (pbsKey.toLowerCase() === lowerKey) {
        const entry = currentEntry as Trainer;

        (entry as unknown as Record<string, unknown>)[field] = value;

        const entryLines: Partial< 
          Record<keyof typeof entrySchema, number> 
        > = entry.lines;

        entryLines[field as keyof typeof entrySchema] = idx;

        matched = true;
        break;
      }
    }

    if (!matched) {
      currentEntry.other += `${key.trim()} = ${value} \n`;
    }
  }

  // Save last Trainer
  if (currentEntry) {
    if (currentPokemon) {
      currentEntry.party.push(currentPokemon);
    }

    entries.push(currentEntry);
  }
  
  return {
    entries,
    lines
  }
}