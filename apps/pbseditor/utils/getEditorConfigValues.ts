import type { PBSConfig } from "@/types/pbsConfig";

import type {
  EditorConfigKey
} from "@/types/editor/editor.type";

export function getEditorConfigValues(
  config: PBSConfig,
  keys: readonly EditorConfigKey[]
): Partial<Record<EditorConfigKey, unknown>> {
  const values: Partial<Record<EditorConfigKey, unknown>> = {};

  for (const key of keys) {
    if (key in config.definitions) {
      values[key] =
        config.definitions[key as keyof typeof config.definitions];
    } else if (key in config.project) {
      values[key] =
        config.project[key as keyof typeof config.project];
    } else if (key in config.preferences) {
      values[key] =
        config.preferences[key as keyof typeof config.preferences];
    }
  }

  return values;
}