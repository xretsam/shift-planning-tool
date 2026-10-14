import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceList } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { SelectField } from '../../shared/components/ui/FormField';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { formatServerTimestamp } from '../../shared/i18n/serverTime';
import { auditListRequest, type AuditEntry } from '../../features/audit/model/audit';
import '../../features/audit/styles.css';

export function AuditHistoryPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const request = useMemo(() => auditListRequest(params), [params]);
  const query = useResourceList('audit-logs', request);
  useEffect(() => {
    if (query.data && request.page! > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
  }, [query.data, request.page, params, setParams]);
  const columns = [
    { key: 'action', header: t('admin.action'), cell: (record: AuditEntry) => <Link className="resource-link" to={paths.auditDetail(record.id!)}>{displayValue(record.actionType, 'actionType')}</Link> },
    { key: 'entity', header: t('admin.entity'), cell: (record: AuditEntry) => displayValue(record.entityType, 'entityType') },
    { key: 'entityId', header: t('admin.entityId'), cell: (record: AuditEntry) => displayValue(record.entityId, 'entityId') },
    { key: 'actor', header: t('admin.actorId'), cell: (record: AuditEntry) => record.actorUserId == null ? t('audit.actorUnknown') : displayValue(record.actorUserId, 'actorUserId') },
    { key: 'message', header: t('fields.message'), cell: (record: AuditEntry) => displayValue(record.message) },
    { key: 'created', header: t('admin.created'), cell: (record: AuditEntry) => formatServerTimestamp(record.createdAt, i18n.resolvedLanguage) },
  ];
  return <>
    <PageHeader eyebrow={t('navigation.administration')} title={t('navigation.auditHistory')} description={t('audit.description')}
      actions={<Button variant="secondary" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button>} />
    <Card className="resource-section audit-history"><Alert>{t('audit.scopeHint')}</Alert>
      {(query.isPending || query.isError) && <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />}
      {query.isSuccess && <><div className="resource-heading"><p>{t('audit.count', { count: query.data.totalElements })}</p></div>
        <DataTable caption={t('navigation.auditHistory')} columns={columns} rows={query.data.content} rowKey={record => record.id!} emptyMessage={t('audit.empty')} />
        <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
          <Pagination page={request.page!} totalPages={query.data.totalPages} disabled={query.isFetching} onPageChange={page => setParams(updateListParams(params, { page }))} /></div></>}
    </Card>
  </>;
}
