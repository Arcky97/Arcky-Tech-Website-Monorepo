import type { I18nConfig } from "next-i18next/proxy";

type Translations = Record<string, unknown>;

const supportedLngs = [
  "de-AT",
  "de-CH",
  "de-DE",
  "en-GB",
  "en-US",
  "es-ES",
  "es-MX",
  "fr-BE",
  "fr-FR",
  "ja-JP",
  "nl-BE",
  "nl-NL",
  "pt-BR",
  "pt-PT",
  "zh-CN",
  "zh-TW",
] as const;

const regionalFallbacks: Record<string, string> = {
  "de-AT": "de-DE",
  "de-CH": "de-DE",
  "en-US": "en-GB",
  "es-MX": "es-ES",
  "fr-BE": "fr-FR",
  "nl-NL": "nl-BE",
  "pt-BR": "pt-PT",
};

const namespaces = [
  "abilities",
  "berryplants",
  "buttons",
  "common",
  "encounters",
  "errors",
  "footer",
  "forms",
  "home",
  "imports",
  "items",
  "mapmetadata",
  "modals",
  "moves",
  "nav",
  "pokemon",
  "settings",
  "tabs",
  "toasts",
  "townmap",
  "trainers",
  "trainertypes",
  "types"
] as const;

// Check whether a value is a plain translation object.
function isRecord(value: unknown): value is Translations {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

// Recursively merge regional translations with the base language.
function mergeTranslations(
  base: Translations,
  overrides: Translations
): Translations {
  const result = { ...base };

  for (const [key, value] of Object.entries(overrides)) {
    if (isRecord(value) && isRecord(result[key])) {
      result[key] = mergeTranslations(result[key], value);
    } else {
      result[key] = value;
    }
  }

  return result;
}

// Load a translation file.
async function loadTranslations(
  language: string,
  namespace: string,
  optional = false
): Promise<Translations | null> {
  try {
    let translations: unknown;

    if (process.env.NODE_ENV === "development") {
      const fs = await import("fs/promises");
      const path = await import("path");

      const filePath = path.resolve(
        process.cwd(),
        "app",
        "i18n",
        "locales",
        language,
        `${namespace}.json`
      );

      const content = await fs.readFile(filePath, "utf8");

      translations = JSON.parse(content);
    } else {
      const translationModule = await import(
        `./app/i18n/locales/${language}/${namespace}.json`
      );

      translations = translationModule.default;
    }

    if (!isRecord(translations)) {
      throw new Error(
        `Invalid translations: ${language}/${namespace}.json`
      );
    }

    return translations;
  } catch (error) {
    if (optional) {
      const code =
        error !== null && typeof error === "object" && "code" in error
          ? error.code
          : undefined;

      if (code === "ENOENT" || code === "MODULE_NOT_FOUND") {
        return null;
      }
    }

    throw error;
  }
}

// Load and merge regional translations.
const resourceLoader: I18nConfig["resourceLoader"] = async (
  language,
  namespace
) => {
  const baseLanguage = regionalFallbacks[language];

  // Base languages load their own translations.
  if (!baseLanguage) {
    const translations = await loadTranslations(
      language,
      namespace
    );

    if (!translations) {
      throw new Error(
        `Missing translations: ${language}/${namespace}.json`
      );
    }

    return translations;
  }

  // Regional languages inherit their base translations.
  const [base, overrides] = await Promise.all([
    loadTranslations(baseLanguage, namespace),
    loadTranslations(language, namespace, true),
  ]);

  if (!base) {
    throw new Error(
      `Missing base translations: ${baseLanguage}/${namespace}.json`
    );
  }

  return mergeTranslations(base, overrides ?? {});
};

// i18next configuration.
const i18nConfig: I18nConfig = {
  supportedLngs: [...supportedLngs],

  fallbackLng: "en-US",

  defaultNS: "common",

  ns: [...namespaces],

  i18nextOptions: {
    load: "currentOnly",
  },

  resourceLoader,

  reloadOnPrerender:
    process.env.NODE_ENV === "development",
};

export default i18nConfig;