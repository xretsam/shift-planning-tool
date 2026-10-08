import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { ApiError } from '../../../shared/api/ApiClient';
import { useAuthentication } from '../../../app/authentication/useAuthentication';
import { preferredLanguageSchema } from '../model/profile';
import { TextField } from '../../../shared/components/ui/FormField';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import type { components } from '../../../shared/api/generated/schema';

type User = components['schemas']['UserResponse'];

export function LanguagePreferenceForm({ user }: { user: User }) {
  const api = useApiClient();
  const queries = useQueryClient();
  const { mode, identity } = useAuthentication();
  const savedLanguage = user.preferredLanguage ?? '';
  const [draft, setDraft] = useState({ saved: savedLanguage, value: savedLanguage });
  if (draft.saved !== savedLanguage) {
    setDraft({ saved: savedLanguage, value: draft.value === draft.saved ? savedLanguage : draft.value });
  }
  const language = draft.value;
  const [fieldError, setFieldError] = useState<string>();
  const mutation = useMutation({
    mutationFn: (preferredLanguage: string) => api.patch<User, components['schemas']['ChangePreferredLanguageRequest']>(
      '/api/users/me/language', { preferredLanguage }),
    onSuccess: updated => {
      const key = ['current-user', mode, identity?.subject];
      // A response arriving after sign-out must not recreate the previous account's cache.
      const current = queries.getQueryData<User>(key);
      if (current && current.id === updated.id) queries.setQueryData(key, updated);
      setDraft({ saved: updated.preferredLanguage ?? '', value: updated.preferredLanguage ?? '' });
    },
    onError: error => {
      if (error instanceof ApiError) setFieldError(error.validationErrors.preferredLanguage);
    },
  });

  return <form className="language-preference" onSubmit={event => {
    event.preventDefault();
    const result = preferredLanguageSchema.safeParse(language);
    if (!result.success) { setFieldError(result.error.issues[0].message); return; }
    setFieldError(undefined);
    mutation.mutate(result.data);
  }}>
    {mutation.isError && <Alert tone="error">{mutation.error instanceof ApiError ? mutation.error.message : 'We couldn’t save your preference. Please try again.'}</Alert>}
    {mutation.isSuccess && <Alert tone="success">Language preference saved.</Alert>}
    <TextField label="Preferred language" name="preferredLanguage" value={language} required maxLength={10}
      list="language-suggestions" autoCapitalize="none" spellCheck={false} disabled={mutation.isPending}
      hint="Enter a language code, such as en, ru, or kk. Your preference is saved to your account; the interface currently uses English."
      error={fieldError} onChange={event => { setDraft({ saved: savedLanguage, value: event.target.value }); setFieldError(undefined); mutation.reset(); }} />
    <datalist id="language-suggestions"><option value="en">English</option><option value="ru">Russian</option><option value="kk">Kazakh</option></datalist>
    <Button type="submit" loading={mutation.isPending} disabled={language.trim() === (user.preferredLanguage ?? '')}>
      {mutation.isPending ? 'Saving…' : 'Save preference'}
    </Button>
  </form>;
}
