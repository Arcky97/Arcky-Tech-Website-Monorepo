import { PBS_PLUGIN_DEFINITIONS } from "./pbsPluginDefinitions";
import { v4 as uuid } from "uuid";
import { ToastPayload } from "@/types/toasts.type";
import { ToastError } from "@/lib/ToastError";
import i18nConfig from "@/i18n.config";

const REQUIRED_FOLDERS = ["Graphics", "Plugins", "PBS"] as const;

export interface DetectedPBSPlugins {
  arckyRMPlugin: boolean;
  arckyPMPlugin: boolean;
}

export interface PBSProjectValidationResult {
  valid: true;
  plugins: DetectedPBSPlugins;
  toasts: ToastPayload[]
}

export async function validatePBSProjectFolder(
  root: FileSystemDirectoryHandle,
  language: string
): Promise<PBSProjectValidationResult> {
  const rootEntries = new Set<string>();
  const toasts: ToastPayload[] = [];

  for await (const [name, handle] of root.entries()) {
    if (handle.kind === "directory") {
      rootEntries.add(name.toLocaleLowerCase());
    }
  }

  const missingFolders = REQUIRED_FOLDERS.filter(
    folder => !rootEntries.has(folder.toLocaleLowerCase())
  );

  const formatter = new Intl.ListFormat(language, {
    style: "long",
    type: "conjunction"
  });

  const formattedFolders = formatter.format(missingFolders);

  if (missingFolders.length > 0) {
    throw new ToastError(
      `Invalid Pokémon Essentials project (${root.name}). Missing required ${missingFolders.length > 1 ? "folders" : "folder"}: ${formattedFolders}.`, 
      { 
        translationKey: missingFolders.length > 1 ? "invalidProjectFolderMulti" : "invalidProjectFolderSingle",
        translationParams: {
          project: root.name,
          folders: formattedFolders
        }
      }
    );
  }

  const pluginsDirectory = await root.getDirectoryHandle("Plugins");
  const installedPluginFolders = new Set<string>();

  for await (const [name, handle] of pluginsDirectory.entries()) {
    if (handle.kind === "directory") {
      installedPluginFolders.add(normalizeName(name));
    }
  }

  const detectedPlugins: DetectedPBSPlugins = {
    arckyRMPlugin: false,
    arckyPMPlugin: false
  };

  for (const plugin of PBS_PLUGIN_DEFINITIONS) {
    const installed = installedPluginFolders.has(
      normalizeName(plugin.folderName)
    );

    detectedPlugins[plugin.configKey] = installed;
  }

  return {
    valid: true,
    plugins: detectedPlugins,
    toasts
  };
}

function normalizeName(name: string): string {
  return name 
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase();
}