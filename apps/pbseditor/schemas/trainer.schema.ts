import { PBSSchema } from "@/types/pbs/pbs.type";

export const trainerSchema = {
  items: "Items",
  loseText: "LoseText",

  pokemon: {
    name: "Name",
    moves: "Moves",
    abilityIndex: "AbilityIndex",
    gender: "Gender",
    iv: "IV",
    shiny: "Shiny",
    ball: "Ball",
    item: "Item",
    shadow: "Shadow"
  }
} as const