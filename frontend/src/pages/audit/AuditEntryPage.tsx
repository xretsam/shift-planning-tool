import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { formatServerTimestamp } from '../../shared/i18n/serverTime';
import { canLoadAuditTarget, type AuditEntity } from '../../features/audit/model/audit';
import { AuditTargetDialog } from '../../features/audit/components/AuditTargetDialog';

export function AuditEntryPage() {
  const { t, i18n } = useTranslation();
  const id = routeId(useParams().auditLogId);
  const query = useResourceDetail('audit-logs', id ?? 0);
  const account = useCurrentUser();
  const [target, setTarget] = useState<{ entity: AuditEntity; id: number } | null>(null);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const entry = query.data;
  const relatedAllowed = entry.entityType && canLoadAuditTarget(account.data, entry.entityType, entry.entityId);
  return <>
    <PageHeader eyebrow={t('navigation.auditHistory')} title={displayValue(entry.actionType, 'actionType')} description={t('audit.entryNumber', { id: entry.id })}
      actions={<Link className="button button--secondary button--md" to={paths.audit}>{t('audit.backToList')}</Link>} />
    <Card className="resource-section"><dl className="resource-details">
      <div><dt>{t('admin.entity')}</dt><dd>{displayValue(entry.entityType, 'entityType')}</dd></div>
      <div><dt>{t('admin.entityId')}</dt><dd>{displayValue(entry.entityId, 'entityId')}</dd></div>
      <div><dt>{t('admin.actorId')}</dt><dd>{entry.actorUserId == null ? t('audit.actorUnknown') : displayValue(entry.actorUserId, 'actorUserId')}</dd></div>
      <div><dt>{t('admin.created')}</dt><dd>{formatServerTimestamp(entry.createdAt, i18n.resolvedLanguage)}</dd></div>
      <div><dt>{t('fields.message')}</dt><dd>{displayValue(entry.message)}</dd></div>
    </dl>
      <p className="resource-description">{t('audit.actorHint')}</p>
      <div className="resource-actions">
        {relatedAllowed && <Button variant="secondary" onClick={() => setTarget({ entity: entry.entityType!, id: entry.entityId! })}>{t('audit.viewRelated')}</Button>}
        {canLoadAuditTarget(account.data, 'USER', entry.actorUserId) && <Button variant="secondary" onClick={() => setTarget({ entity: 'USER', id: entry.actorUserId! })}>{t('audit.viewActor')}</Button>}
      </div>
      {!relatedAllowed && <p className="field-hint">{t('audit.targetDenied')}</p>}
    </Card>
    {target && <AuditTargetDialog {...target} onClose={() => setTarget(null)} />}
  </>;
}
