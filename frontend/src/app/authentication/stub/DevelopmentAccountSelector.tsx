import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthentication } from '../useAuthentication';
import { paths } from '../../router/paths';
import { SelectField } from '../../../shared/components/ui/FormField';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { Alert } from '../../../shared/components/ui/Alert';
import { errorMessage } from '../../../shared/i18n/messages';
import { developmentAccountLabel } from './developmentAccounts';
import './developmentAccounts.css';

export function DevelopmentAccountSelector() {
  const auth = useAuthentication();
  if (!import.meta.env.DEV || auth.mode !== 'stub' || !auth.developmentAccounts) return null;
  return <AccountSelector key={auth.developmentAccounts.selectedSubject} selection={auth.developmentAccounts} authenticated={auth.authenticated} />;
}
function AccountSelector({ selection, authenticated }: { selection: NonNullable<ReturnType<typeof useAuthentication>['developmentAccounts']>; authenticated: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(selection.selectedSubject);
  const [error, setError] = useState<string | null>(null);
  return <aside className="development-accounts" aria-label={t('developmentAccounts.title')}>
    <form onSubmit={event => {
      event.preventDefault();
      if (authenticated && subject === selection.selectedSubject) return;
      try {
        selection.selectAccount(subject);
        navigate(paths.root, { replace: true });
      } catch (error) { setError(errorMessage(error)); }
    }}>
      <Badge tone="warning">{t('developmentAccounts.developmentOnly')}</Badge>
      <SelectField label={t('developmentAccounts.title')} value={subject} onChange={event => { setSubject(event.target.value); setError(null); }}>
        {selection.accounts.map(account => <option key={account.subject} value={account.subject}>{t('developmentAccounts.option', { label: t(developmentAccountLabel(account)), email: account.email })}</option>)}
      </SelectField>
      <Button variant="secondary" size="sm" type="submit" disabled={authenticated && subject === selection.selectedSubject}>{t('developmentAccounts.switch')}</Button>
    </form>
    <p className="field-hint">{t('developmentAccounts.description')}</p>
    {error && <Alert tone="error">{error}</Alert>}
  </aside>;
}
