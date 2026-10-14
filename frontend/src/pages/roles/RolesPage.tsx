import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceOptions } from '../../app/api/useResourceQueries';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { paths } from '../../app/router/paths';
import { listState, updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { Badge } from '../../shared/components/ui/Badge';
import { SelectField } from '../../shared/components/ui/FormField';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { RoleFormDialog } from '../../features/roles/components/RoleFormDialog';
import { RoleDeleteDialog } from '../../features/roles/components/RoleDeleteDialog';
import { canCreateRole, canManageRole, type Role } from '../../features/roles/model/roles';
import '../../features/roles/styles.css';

export function RolesPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const query = useResourceOptions('roles', {});
  const [params, setParams] = useSearchParams();
  const { page, size } = listState(params);
  const records = useMemo(() => [...(query.data ?? [])].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '') || a.id! - b.id!), [query.data]);
  const totalPages = Math.ceil(records.length / size);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<{ kind: 'edit' | 'delete'; record: Role } | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => {
    if (query.isSuccess && page > Math.max(0, totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, totalPages - 1) }), { replace: true });
  }, [query.isSuccess, page, totalPages, params, setParams]);
  const columns = [
    { key: 'name', header: t('admin.role'), cell: (record: Role) => <Link className="resource-link" to={paths.roleDetail(record.id!)}>{record.name}</Link> },
    { key: 'description', header: t('admin.description'), cell: (record: Role) => displayValue(record.description) },
    { key: 'kind', header: t('admin.type'), cell: (record: Role) => <Badge tone="neutral">{t(record.systemManaged ? 'roles.builtIn' : 'roles.custom')}</Badge> },
    { key: 'level', header: t('admin.managementLevel'), cell: (record: Role) => displayValue(record.managementLevel) },
    { key: 'limit', header: t('admin.maximumAssignableLevel'), cell: (record: Role) => displayValue(record.maxAssignableRoleLevel) },
    { key: 'permissions', header: t('admin.permissions'), cell: (record: Role) => displayValue(record.permissions, 'permissions') },
    { key: 'actions', header: t('departments.actions'), cell: (record: Role) => <div className="resource-actions">
      {canManageRole(account.data, record, 'edit') && <Button size="sm" variant="secondary" aria-label={t('roles.editNamed', { name: record.name })} onClick={() => { setSuccess(null); setSelected({ kind: 'edit', record }); }}>{t('admin.editRecord')}</Button>}
      {canManageRole(account.data, record, 'delete') && <Button size="sm" variant="ghost" aria-label={t('roles.deleteNamed', { name: record.name })} onClick={() => { setSuccess(null); setSelected({ kind: 'delete', record }); }}>{t('departments.deleteAction')}</Button>}
    </div> },
  ];
  return <>
    <PageHeader eyebrow={t('navigation.administration')} title={t('navigation.rolesPermissions')} description={t('roles.description')}
      actions={canCreateRole(account.data) && <Button onClick={() => { setSuccess(null); setCreating(true); }}>{t('roles.createAction')}</Button>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="resource-section roles-list">
      <div className="resource-heading"><p>{t('roles.summary', { count: records.length, level: account.data?.maxAssignableRoleLevel })}</p><Button variant="secondary" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
      <Alert>{t('roles.protectedHint')}</Alert>
      {(query.isPending || query.isError) && <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />}
      {query.isSuccess && <><DataTable caption={t('navigation.rolesPermissions')} columns={columns} rows={records.slice(page * size, (page + 1) * size)} rowKey={record => record.id!} />
        <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(value => <option key={value} value={value}>{value}</option>)}</SelectField>
          <Pagination page={page} totalPages={totalPages} disabled={query.isFetching} onPageChange={value => setParams(updateListParams(params, { page: value }))} /></div></>}
    </Card>
    {creating && <RoleFormDialog onClose={() => setCreating(false)} onSaved={() => setSuccess(t('roles.saved'))} />}
    {selected?.kind === 'edit' && <RoleFormDialog record={selected.record} onClose={() => setSelected(null)} onSaved={() => setSuccess(t('roles.saved'))} />}
    {selected?.kind === 'delete' && <RoleDeleteDialog record={selected.record} onClose={() => setSelected(null)} onDeleted={() => setSuccess(t('roles.deleted'))} />}
  </>;
}
