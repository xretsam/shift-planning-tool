import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { useAuthentication } from '../../../app/authentication/useAuthentication';
import { preferredLanguageSchema } from '../model/profile';
import { supportedLanguageCodes, resolveLanguage, isSupportedLocale } from '../../../shared/i18n/languages';
import { errorMessage, validationMessage } from '../../../shared/i18n/messages';
import { SelectField } from '../../../shared/components/ui/FormField';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import type { components } from '../../../shared/api/generated/schema';

type User = components['schemas']['UserResponse'];

export function LanguagePreferenceForm({ user }: { user: User }) {
  const { t } = useTranslation();
  const api = useApiClient();
  const queries = useQueryClient();
  const { mode, identity } = useAuthentication();
  const savedLanguage = user.preferredLanguage ?? '';
  const [draft, setDraft] = useState({ saved: savedLanguage, value: resolveLanguage(savedLanguage) });
  if (draft.saved !== savedLanguage) {
    setDraft({ saved: savedLanguage, value: resolveLanguage(savedLanguage) });
  }
  const [fieldError, setFieldError] = useState<string>();
  const mutation = useMutation({
    mutationFn: (preferredLanguage: string) => api.patch<User, components['schemas']['ChangePreferredLanguageRequest']>(
      '/api/users/me/language', { preferredLanguage }),
    onSuccess: updated => {
      const key = ['current-user', mode, identity?.subject];
      const current = queries.getQueryData<User>(key);
      if (current && current.id === updated.id) queries.setQueryData(key, updated);
      setDraft({ saved: updated.preferredLanguage ?? '', value: resolveLanguage(updated.preferredLanguage) });
    },
  });

  return <form className="language-preference" onSubmit={event => {
    event.preventDefault();
    const result = preferredLanguageSchema.safeParse(draft.value);
    if (!result.success) { setFieldError(validationMessage(result.error.issues[0].message)); return; }
    setFieldError(undefined);
    mutation.mutate(result.data);
  }}>
    {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
    {mutation.isSuccess && <Alert tone="success">{t('account.languagePreferenceSaved')}</Alert>}
    {savedLanguage && !isSupportedLocale(savedLanguage) && <Alert>{t('account.unsupportedLanguage')}</Alert>}
    <SelectField label={t('account.preferredLanguage')} name="preferredLanguage" value={draft.value}
      required disabled={mutation.isPending} hint={t('account.languageHint')} error={fieldError}
      onChange={event => { setDraft({ saved: savedLanguage, value: resolveLanguage(event.target.value) }); setFieldError(undefined); mutation.reset(); }}>
      {supportedLanguageCodes.map(language => <option key={language} value={language}>{t(`languages.${language}`)}</option>)}
    </SelectField>
    <Button type="submit" loading={mutation.isPending} disabled={isSupportedLocale(savedLanguage) && resolveLanguage(savedLanguage) === draft.value}>
      {mutation.isPending ? t('account.saving') : t('account.savePreference')}
    </Button>
  </form>;
}
