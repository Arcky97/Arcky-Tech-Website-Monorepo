import type { PBSSchema } from "./pbs.type";
import { trainerSchema } from "@/schemas/trainer.schema";

type TrainerSchema = Omit<typeof trainerSchema, "pokemon">;

type PokemonSchema = typeof trainerSchema.pokemon;

export type TrainerPokemon = {
  species: string;
  lines: {
    species: number;
  } & Partial<Record<keyof PokemonSchema, number>>;
} & {
  [K in keyof PokemonSchema]: string;
};

export type Trainer = {
  id: string;
  party: TrainerPokemon[];
  other: string;
  lines: {
    id: number;
  } & Partial<Record<keyof TrainerSchema, number>>;
} & {
  [key in keyof TrainerSchema]: string;
};

export type TrainerParseResult = {
  entries: Trainer[];
  lines: string[];
};