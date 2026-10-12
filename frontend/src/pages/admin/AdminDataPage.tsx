import { displayValue, errorMessage } from '../../shared/i18n/messages';
import { useTranslation } from 'react-i18next';
import '../../features/admin-data/styles.css';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthentication } from '../../app/authentication/useAuthentication';
import { canReadResource } from '../../app/session/resourceAccess';
import { accessVersion, retryApiQuery } from '../../app/api/resourceQueries';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useApiClient } from '../../shared/api/ApiClientProvider';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Button } from '../../shared/components/ui/Button';
import { Badge } from '../../shared/components/ui/Badge';
import { Alert } from '../../shared/components/ui/Alert';
import { Card } from '../../shared/components/ui/Card';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { SelectField } from '../../shared/components/ui/FormField';
import { Icon } from '../../shared/components/ui/Icon';
import { resources, getResource, type AdminRecord } from '../../features/admin-data/model/resources';
import { getRecords } from '../../features/admin-data/api/adminDataApi';
import { ResourceFilters } from '../../features/admin-data/components/ResourceFilters';
import { RecordDialog } from '../../features/admin-data/components/RecordDialog';

function cell(value: unknown, field: string) {
  if (typeof value === 'boolean') return <Badge tone={value ? 'success' : 'neutral'}>{displayValue(value)}</Badge>;
  return displayValue(value, field);
}

export function AdminDataPage() {
  const { t } = useTranslation();
  const api = useApiClient();
  const account = useCurrentUser();
  const { identity, mode } = useAuthentication();
  const [params, setParams] = useSearchParams();
  const readableResources = resources.filter(resource => canReadResource(account.data, resource.key));
  const resource = params.has('resource') ? getResource(params.get('resource')) : readableResources[0] ?? resources[0];
  const allowed = account.isAdmin && canReadResource(account.data, resource.key);
  const requestedPage = Number(params.get('page') ?? 0);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0;
  const size = [10, 20, 50, 100].includes(Number(params.get('size'))) ? Number(params.get('size')) : 20;
  const filters = Object.fromEntries(resource.filters.map(field => [field.key, params.get(`filter.${field.key}`) ?? '']));
  const sessionKey = JSON.stringify([mode, identity?.subject, account.data?.id, account.data ? accessVersion(account.data) : null]);
  const [selected, setSelected] = useState<{ resourceKey: string; record: AdminRecord } | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['admin-data', sessionKey, resource.key, 'list', page, size, filters],
    queryFn: ({ signal }) => getRecords(api, resource, page, size, filters, account.data!.id!, signal),
    enabled: allowed && typeof account.data?.id === 'number', retry: retryApiQuery,
  });
  useEffect(() => {
    if (query.data && page > Math.max(0, query.data.totalPages - 1)) {
      const next = new URLSearchParams(params);
      next.set('page', String(Math.max(0, query.data.totalPages - 1)));
      setParams(next, { replace: true });
    }
  }, [query.data, page, params, setParams]);
  const columns = [
    { key: 'id', header: t("admin.id"), cell: (row: AdminRecord) => <span className="record-id">#{row.id}</span> },
    ...resource.columns.map(column => ({ key: column.key, header: t(column.label), cell: (row: AdminRecord) => cell(row[column.key], column.key) })),
    { key: 'actions', header: t("admin.details"), cell: (row: AdminRecord) => <Button variant="ghost" size="sm"
      aria-label={t("admin.viewRecordId", { id: row.id })} onClick={() => setSelected({ resourceKey: resource.key, record: row })}>{t("admin.view")}<Icon name="arrow" size={15} /></Button> },
  ];

  return <>
    <PageHeader eyebrow={t('admin.administrationEyebrow')} title={t("navigation.adminData")} description={t("admin.inspectAndMaintainApplicationRecords")}
      actions={<Button variant="secondary" loading={query.isFetching} disabled={!allowed} onClick={() => { if (allowed) void query.refetch(); }}>{t("admin.refresh")}</Button>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="admin-toolbar">
      <div className="admin-resource-selector"><SelectField label={t("admin.resource")} value={resource.key} onChange={event => {
        setParams({ resource: event.target.value }); setSelected(null); setSuccess(null);
      }}>{readableResources.map(entry => <option key={entry.key} value={entry.key}>{t(entry.label)}</option>)}</SelectField>
        <Badge tone="success">{t("account.systemAdministrator")}</Badge>
      </div>
      <p className="field-hint">{t(resource.description)}</p>
      <ResourceFilters key={`${resource.key}:${JSON.stringify(filters)}`} resource={resource} values={filters} onApply={values => {
        const next = new URLSearchParams({ resource: resource.key, size: String(size) });
        for (const [name, value] of Object.entries(values)) if (value) next.set(`filter.${name}`, value);
        setParams(next); setSelected(null);
      }} />
    </Card>
    {allowed && query.isError && <Alert tone="error">{t("admin.loadRecordsError", { message: errorMessage(query.error) })}</Alert>}
    {!allowed && <Card><EmptyState icon="shield" title={t('access.deniedHeading')} description={t('access.deniedDescription')} /></Card>}
    {allowed && <><div className="admin-results-heading"><h2>{t(resource.label)}</h2>
      <span aria-live="polite">{query.isPending ? t("common.loadingRecords") : query.data ? t("admin.recordCount", { count: query.data.totalElements }) : t("admin.unavailable")}</span>
    </div>
    {!query.isError && <DataTable caption={t(resource.label)} columns={columns} rows={query.data?.content ?? []}
      rowKey={row => row.id} loading={query.isPending} emptyMessage={t("admin.noRecordsMatchTheseFilters")} />}
    <div className="admin-pagination"><SelectField label={t("admin.rowsPerPage")} value={size} onChange={event => {
      const next = new URLSearchParams(params); next.set('size', event.target.value); next.delete('page'); setParams(next);
    }}>{[10, 20, 50, 100].map(value => <option value={value} key={value}>{value}</option>)}</SelectField>
      <Pagination page={page} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
        onPageChange={value => { const next = new URLSearchParams(params); next.set('page', String(value)); setParams(next); }} />
    </div>
    {selected?.resourceKey === resource.key && <RecordDialog key={`${resource.key}:${selected.record.id}`} resource={resource}
      record={selected.record} sessionKey={sessionKey} currentUserId={account.data!.id!}
      onClose={() => setSelected(null)} onSaved={setSuccess} />}</>}
  </>;
}
