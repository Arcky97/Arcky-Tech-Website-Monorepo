import { PBSProjectPlugins } from "@/services/pbsPluginDefinitions";

export interface PBSUserPreferences {
  language: string;
  autosave: boolean;
  unitSystem: "Metric" | "Imperial";
  noTypeLimit: boolean;
}

export interface PBSProjectConfig {
  fileAccess: boolean;
  pbsFolder: string;
  plugins: PBSProjectPlugins;
}

export interface PBSCustomDefinitions {
  abilityFlags: string[];
  encounterTypes: string[];
  fieldUses: string[];
  battleUses: string[];
  itemFlags: string[];
  weathers: string[];
  environments: string[];
  mapFlags: string[];
  targets: string[];
  moveFlags: string[];
  genderRatios: string[];
  growthRates: string[];
  eggGroups: string[];
  colors: string[];
  shapes: string[];
  habitats: string[];
  speciesFlags: string[];
  evolutions: [string, string?][];
  trainerPokemonNatures: string[];
  trainerTypeFlags: string[];
  typeFlags: string[];
}
export interface PBSProjectSummary {
  projectId: string;
  name: string;
  slug: string;
}

export interface PBSConfig {
  version: number;
  setupCompleted: boolean;
  preferences: PBSUserPreferences;
  project: PBSProjectConfig;
  definitions: PBSCustomDefinitions;
  activeProjectId: string | null;
  projects: PBSProjectSummary[];
}