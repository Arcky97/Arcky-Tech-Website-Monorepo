import common from '../app/i18n/locales/en-GB/common.json'
import abilities from '../app/i18n/locales/en-GB/abilities.json';
import buttons from '../app/i18n/locales/en-GB/buttons.json';
import settings from '../app/i18n/locales/en-GB/settings.json';
import errors from '../app/i18n/locales/en-GB/errors.json';

export const resources = {
  common,
  abilities,
  buttons,
  settings,
  errors
} as const;

export type AvailableNameSpaces = keyof typeof resources;