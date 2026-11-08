export type PokemonState = "active" | "idle" | "defeated";

export type SideEvent = {
  pokemon: string;
  timestamp: string;
  state?: PokemonState;
};

export type Episode = {
  id: string;
  title?: string;
  format: string;
  start: string;
  end?: string;
  opponent: SideEvent[];
  player: SideEvent[];
};
