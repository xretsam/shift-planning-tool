import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { canLoadAuditTarget, auditTargetPath, type AuditEntity } from '../model/audit';

export function AuditTargetDialog({ entity, id, onClose }: { entity: AuditEntity; id: number; onClose: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const allowed = canLoadAuditTarget(account.data, entity, id);
  const user = useResourceDetail('users', id, allowed && entity === 'USER');
  const contract = useResourceDetail('contracts', id, allowed && entity === 'CONTRACT');
  const shift = useResourceDetail('shifts', id, allowed && entity === 'SHIFT');
  const assignment = useResourceDetail('shift-assignments', id, allowed && entity === 'SHIFT_ASSIGNMENT');
  const query = entity === 'USER' ? user : entity === 'CONTRACT' ? contract : entity === 'SHIFT' ? shift : assignment;
  const path = query.isSuccess ? auditTargetPath(account.data, entity, id, query.data) : undefined;
  const status = query.error instanceof ApiError && [403, 404].includes(query.error.status) ? query.error.status : undefined;
  return <Dialog open title={t('audit.relatedTitle')} onClose={onClose}
    footer={<><Button variant="secondary" onClick={onClose}>{t('common.closeDialog')}</Button>
      {path && allowed && <Link className="button button--primary button--md" to={path}>{t('audit.openRecord')}</Link>}</>}>
    <div className="resource-confirmation">
      {!allowed ? <Alert>{t('audit.targetDenied')}</Alert> : status ? <Alert>{t(status === 404 ? 'audit.targetMissing' : 'audit.targetDenied')}</Alert>
        : query.isPending || query.isError ? <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />
          : <Alert>{t(path ? 'audit.targetAvailable' : 'audit.targetDenied')}</Alert>}
    </div>
  </Dialog>;
}
