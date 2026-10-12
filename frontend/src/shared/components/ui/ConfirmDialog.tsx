import { useTranslation } from 'react-i18next';
import { Dialog } from './Dialog';
import { Button } from './Button';
import { Alert } from './Alert';

export function ConfirmDialog({ title, description, hint, action, pending, allowed = true, checking = false, error, onClose, onConfirm }: {
  title: string; description: string; hint?: string; action: string; pending: boolean; allowed?: boolean; checking?: boolean; error?: string; onClose: () => void; onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return <Dialog open title={title} description={description} busy={pending} onClose={onClose} footer={<>
    <Button variant="secondary" disabled={pending} onClick={onClose}>{t('admin.cancel')}</Button>
    <Button variant="danger" loading={pending} disabled={!allowed || checking} onClick={onConfirm}>{action}</Button>
  </>}>
    <div className="resource-confirmation">
      {checking && <p role="status">{t('access.checking')}</p>}
      {!allowed && !checking && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  </Dialog>;
}
