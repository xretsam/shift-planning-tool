import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../i18n/messages';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { Button } from './Button';

export function QueryFeedback({ pending, error, retry }: { pending?: boolean; error?: unknown; retry: () => void }) {
  const { t } = useTranslation();
  if (pending) return <p role="status">{t('common.loadingRecords')}</p>;
  return <Card><EmptyState title={t('common.loadFailed')} description={errorMessage(error)}
    action={<Button variant="secondary" onClick={retry}>{t('common.retry')}</Button>} /></Card>;
}
