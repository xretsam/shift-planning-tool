import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json' with { type: 'json' };
import de from './locales/de.json' with { type: 'json' };
import { supportedLanguageCodes } from './languages.ts';

export type TranslationKey = keyof typeof en;
export const i18n = createInstance();

// Bundled resources initialize synchronously, including bootstrap and error screens.
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, de: { translation: de } },
  lng: 'en', fallbackLng: 'en', supportedLngs: [...supportedLanguageCodes],
  keySeparator: false, initAsync: false, enableSelector: false,
  interpolation: { escapeValue: false }, returnNull: false,
});

export const translate = i18n.t;
export function isTranslationKey(value: string): value is TranslationKey {
  return Object.hasOwn(en, value);
}
