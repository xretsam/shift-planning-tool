import { useEffect } from 'react';
import { useCurrentUser } from '../session/useCurrentUser';
import { i18n } from '../../shared/i18n/i18n';
import { resolveLanguage } from '../../shared/i18n/languages';

export function AccountLanguageSync() {
  const account = useCurrentUser();
  const language = resolveLanguage(account.data?.preferredLanguage);
  useEffect(() => { void i18n.changeLanguage(language); }, [language]);
  useEffect(() => {
    const update = () => { document.documentElement.lang = resolveLanguage(i18n.resolvedLanguage); };
    update(); i18n.on('languageChanged', update);
    return () => { i18n.off('languageChanged', update); };
  }, []);
  return null;
}
