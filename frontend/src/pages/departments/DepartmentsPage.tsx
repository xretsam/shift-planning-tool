import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceList } from '../../app/api/useResourceQueries';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { SelectField } from '../../shared/components/ui/FormField';
import { Icon } from '../../shared/components/ui/Icon';
import { displayValue, errorMessage } from '../../shared/i18n/messages';
import { DepartmentSearch } from '../../features/departments/components/DepartmentSearch';
import { DepartmentFormDialog } from '../../features/departments/components/DepartmentFormDialog';
import { DeleteDepartmentDialog } from '../../features/departments/components/DeleteDepartmentDialog';
import { canManageDepartments, departmentListParams, departmentListRequest, type Department } from '../../features/departments/model/departments';
import '../../features/departments/styles.css';

type DepartmentDialog = { kind: 'create' } | { kind: 'rename' | 'delete'; department: Department };

export function DepartmentsPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const editable = canManageDepartments(account.data);
  const [params, setParams] = useSearchParams();
  const request = useMemo(() => departmentListRequest(params), [params]);
  const query = useResourceList('departments', request);
  const [dialog, setDialog] = useState<DepartmentDialog | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const rows = query.data?.content ?? [];

  useEffect(() => {
    if (query.data && request.page! > Math.max(0, query.data.totalPages - 1)) {
      setParams(departmentListParams({ ...request, page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
    }
  }, [query.data, request, setParams]);

  const columns = [
    { key: 'name', header: t('departments.nameLabel'), cell: (department: Department) => <Link className="department-name resource-link" to={paths.departmentDetail(department.id!)}><Icon name="building" />{displayValue(department.name)}</Link> },
    { key: 'id', header: t('admin.id'), cell: (department: Department) => displayValue(department.id, 'id') },
    ...(editable ? [{ key: 'actions', header: t('departments.actions'), cell: (department: Department) => <div className="department-actions">
      <Button variant="secondary" size="sm" disabled={!department.id} aria-label={t('departments.renameNamed', { name: department.name })}
        onClick={() => { setSuccess(null); setDialog({ kind: 'rename', department }); }}>{t('departments.renameAction')}</Button>
      <Button variant="ghost" size="sm" disabled={!department.id} aria-label={t('departments.deleteNamed', { name: department.name })}
        onClick={() => { setSuccess(null); setDialog({ kind: 'delete', department }); }}>{t('departments.deleteAction')}</Button>
    </div> }] : []),
  ];

  return <>
    <PageHeader eyebrow={t('navigation.organization')} title={t('navigation.departments')} description={t('departments.description')}
      actions={editable && <Button onClick={() => { setSuccess(null); setDialog({ kind: 'create' }); }}>{t('departments.createAction')}</Button>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="department-toolbar"><DepartmentSearch key={request.name ?? ''} name={request.name ?? ''}
      onSearch={name => { setParams(departmentListParams({ ...request, name, page: 0 })); setSuccess(null); }} /></Card>
    <div className="department-results"><p role="status">{query.isPending ? t('common.loadingRecords')
      : query.data ? t('departments.count', { count: query.data.totalElements }) : t('admin.unavailable')}</p>
      <Button variant="secondary" size="sm" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button>
    </div>
    {query.isError ? <Card><EmptyState icon="building" title={t('departments.loadFailed')} description={errorMessage(query.error)}
      action={<Button variant="secondary" onClick={() => { void query.refetch(); }}>{t('common.retry')}</Button>} /></Card>
      : !query.isPending && rows.length === 0 ? <Card><EmptyState icon="building" title={t(request.name ? 'departments.noMatches' : 'departments.emptyTitle')}
        description={t(request.name ? 'departments.noMatchesDescription' : 'departments.emptyDescription')}
        action={request.name ? <Button variant="secondary" onClick={() => setParams(departmentListParams({ ...request, name: '', page: 0 }))}>{t('departments.clearSearch')}</Button> : undefined} /></Card>
        : <DataTable caption={t('navigation.departments')} columns={columns} rows={rows} rowKey={department => department.id!} loading={query.isPending} />}
    <div className="department-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size}
      onChange={event => setParams(departmentListParams({ ...request, size: Number(event.target.value), page: 0 }))}>
      {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
    </SelectField><Pagination page={request.page!} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
      onPageChange={page => setParams(departmentListParams({ ...request, page }))} /></div>
    {dialog?.kind === 'delete' ? <DeleteDepartmentDialog department={dialog.department} onClose={() => setDialog(null)}
      onDeleted={() => setSuccess(t('departments.deleted', { name: dialog.department.name }))} />
      : dialog && <DepartmentFormDialog department={dialog.kind === 'rename' ? dialog.department : undefined} onClose={() => setDialog(null)}
        onSaved={(department, operation) => setSuccess(t(operation.kind === 'create' ? 'departments.created' : 'departments.renamed', { name: department.name }))} />}
  </>;
}
