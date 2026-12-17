import abilities from '../app/i18n/locales/en-GB/abilities.json';
import berryplants from '../app/i18n/locales/en-GB/berryplants.json';
import buttons from '../app/i18n/locales/en-GB/buttons.json';
import common from '../app/i18n/locales/en-GB/common.json';
import encounters from '../app/i18n/locales/en-GB/encounters.json';
import errors from '../app/i18n/locales/en-GB/errors.json';
import footer from '../app/i18n/locales/en-GB/footer.json';
import forms from '../app/i18n/locales/en-GB/forms.json';
import home from '../app/i18n/locales/en-GB/home.json';
import imports from '../app/i18n/locales/en-GB/imports.json';
import items from '../app/i18n/locales/en-GB/items.json';
import mapmetadata from '../app/i18n/locales/en-GB/mapmetadata.json';
import modals from '../app/i18n/locales/en-GB/modals.json';
import moves from '../app/i18n/locales/en-GB/moves.json';
import nav from '../app/i18n/locales/en-GB/nav.json';
import pokemon from '../app/i18n/locales/en-GB/pokemon.json';
import settings from '../app/i18n/locales/en-GB/settings.json';
import tabs from '../app/i18n/locales/en-GB/tabs.json';
import toasts from '../app/i18n/locales/en-GB/toasts.json';
import townmap from '../app/i18n/locales/en-GB/townmap.json';
import trainers from '../app/i18n/locales/en-GB/trainers.json';
import trainertypes from '../app/i18n/locales/en-GB/trainertypes.json';
import types from '../app/i18n/locales/en-GB/types.json';

export const resources = {
  abilities,
  berryplants,
  buttons,
  common,
  encounters,
  errors,
  footer,
  forms,
  home,
  imports,
  items,
  mapmetadata,
  modals,
  moves,
  nav,
  pokemon,
  settings,
  tabs,
  toasts,
  townmap,
  trainers,
  trainertypes,
  types
} as const;

export type AvailableNameSpaces = keyof typeof resources;