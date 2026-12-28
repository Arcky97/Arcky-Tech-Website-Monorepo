export interface PBSPluginDefinition {
  id: string;
  folderName: string;
  configKey: "arckyRMPlugin" | "arckyPMPlugin"
}

export const PBS_PLUGIN_DEFINITIONS: PBSPluginDefinition[] = [
  {
    id: "arcky-region-map",
    folderName: "Arcky's Region Map",
    configKey: "arckyRMPlugin"
  },
  {
    id: "arcky-poke-market",
    folderName: "Arcky's Poke Market",
    configKey: "arckyPMPlugin"
  }
];

export type PBSPluginKey = PBSPluginDefinition["configKey"];

export type PBSProjectPlugins = {
  [K in PBSPluginKey]: boolean;
};

export function createDefaultPluginState(): PBSProjectPlugins {
  return PBS_PLUGIN_DEFINITIONS.reduce((state, plugin) => {
    state[plugin.configKey] = false;
    return state;
  }, {} as PBSProjectPlugins);
}