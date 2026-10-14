import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Button } from '../../shared/components/ui/Button';
import { SelectField } from '../../shared/components/ui/FormField';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { WorkspaceLinks } from '../../features/employee-workspace/components/WorkspaceLinks';
import { useNotifications } from '../../features/notifications/api/useNotifications';
import { canViewOwnNotification, unreadOnPage } from '../../features/notifications/model/notifications';
import { NotificationCard } from '../../features/notifications/components/NotificationCard';
import '../../features/employee-workspace/styles.css';
import '../../features/shift-planning/styles.css';
import '../../features/notifications/styles.css';

export function NotificationsPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const query = useNotifications(params);
  const rows = (query.data?.content ?? []).filter(record => canViewOwnNotification(account.data, record));
  useEffect(() => {
    if (query.data && query.request.page! > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
  }, [query.data, query.request.page, params, setParams]);
  return <>
    <PageHeader eyebrow={t('workspace.personal')} title={t('navigation.notifications')} description={t('notifications.description')}
      actions={<Button variant="secondary" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button>} />
    <WorkspaceLinks />
    <div className="resource-heading"><p role="status">{query.isPending ? t('common.loadingRecords') : t('notifications.count', { count: query.data?.totalElements ?? 0 })}</p>
      {query.isSuccess && <p>{t('notifications.unreadOnPage', { count: unreadOnPage(rows) })}</p>}</div>
    {query.isPending || query.isError ? <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />
      : rows.length === 0 ? <Card><EmptyState icon="bell" title={t('notifications.emptyTitle')} description={t('notifications.emptyDescription')} /></Card>
        : <ul className="notification-list">{rows.map(record => <NotificationCard key={record.id} record={record} />)}</ul>}
    <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={query.request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
      <Pagination page={query.request.page!} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError} onPageChange={page => setParams(updateListParams(params, { page }))} /></div>
    <p className="field-hint">{t('notifications.refreshHint')}</p>
  </>;
}
