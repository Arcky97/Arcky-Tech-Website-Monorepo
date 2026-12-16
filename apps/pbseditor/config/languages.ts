export const LANGUAGE_COOKIE = "i18next";

// keep in sync with supportedLngs in i18n.config.ts
export const LANGUAGE_LABELS = {
  // English
  "en": "Egnlish",
  "en-GB": "English (United Kingdom)",
  "en-US": "English (United States)",

  // Nederlands
  "nl": "Nederlands",
  "nl-NL": "Nederlands (Nederland)",
  "nl-BE": "Nederlands (België)",

  // Français
  "fr-BE": "Français (Belgique)",
  "fr-FR": "Français (France)",

  // Português
  "pt-PT": "Português (Portugal)",
  "pt-BR": "Português (Brasil)",

  // Español
  "es-ES": "Español (España)",
  "es-MX": "Español (México)",

  // Deutsch
  "de-DE": "Deutsch (Deutschland)",
  "de-AT": "Deutsch (Österreich)",
  "de-CH": "Deutsch (Schweiz)",

  // 日本語
  "ja-JP": "日本語 (日本)",

  // 中文
  "zh-CN": "简体中文 (中国)",
  "zh-TW": "繁體中文 (台灣)",
} as const;

export type SupportedLanguage = keyof typeof LANGUAGE_LABELS;

export const SUPPORTED_LANGUAGES = Object.keys(LANGUAGE_LABELS) as SupportedLanguage[];

export function getLanguageLabel(language: string): string {
  return language in LANGUAGE_LABELS
    ? LANGUAGE_LABELS[language as SupportedLanguage]
    : language;
}

export function setLanguageCookie(lng: string) {
  document.cookie = `${LANGUAGE_COOKIE}=${lng}; path=/; max-age=31536000; samesite=lax`;
}
