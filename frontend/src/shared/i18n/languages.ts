export const supportedLanguageCodes = ['en', 'de'] as const;
export type SupportedLanguage = typeof supportedLanguageCodes[number];

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return supportedLanguageCodes.some(language => language === value);
}

export function resolveLanguage(value?: string | null): SupportedLanguage {
  const base = value?.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return isSupportedLanguage(base) ? base : 'en';
}

export function isSupportedLocale(value?: string | null): boolean {
  return isSupportedLanguage(value?.trim().toLowerCase().split(/[-_]/)[0] ?? '');
}
