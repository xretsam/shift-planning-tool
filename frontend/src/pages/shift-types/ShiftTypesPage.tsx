import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceList, useResourceOptions } from '../../app/api/useResourceQueries';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { hasPermission } from '../../app/session/authorization';
import { paths } from '../../app/router/paths';
import { updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { Badge } from '../../shared/components/ui/Badge';
import { FilterForm } from '../../shared/components/ui/FilterForm';
import { SelectField } from '../../shared/components/ui/FormField';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { ShiftTypeAppearance } from '../../features/shift-types/components/ShiftTypeAppearance';
import { ShiftTypeFormDialog } from '../../features/shift-types/components/ShiftTypeFormDialog';
import { ShiftTypeActionDialog } from '../../features/shift-types/components/ShiftTypeActionDialog';
import { canViewShiftTypeDepartment, canManageShiftTypes, canManageShiftType, canCreateShiftType, shiftTypeListRequest, type ShiftType } from '../../features/shift-types/model/shiftTypes';
import '../../features/shift-types/styles.css';

type SelectedAction = { kind: 'edit' | 'activate' | 'deactivate' | 'delete'; record: ShiftType };
export function ShiftTypesPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const request = useMemo(() => shiftTypeListRequest(params), [params]);
  const allowed = canViewShiftTypeDepartment(account.data, request.departmentId);
  const query = useResourceList('shift-types', request, allowed);
  const departments = useResourceOptions('departments', {});
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<SelectedAction | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const values = Object.fromEntries(['name', 'departmentId', 'active'].map(key => [key, params.get(key) ?? '']));
  useEffect(() => {
    if (query.data && request.page! > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
  }, [query.data, request.page, params, setParams]);
  const columns = [
    { key: 'name', header: t('admin.name'), cell: (record: ShiftType) => <Link className="resource-link" to={paths.shiftTypeDetail(record.id!)}><ShiftTypeAppearance name={record.name} colorCode={record.colorCode} /></Link> },
    { key: 'department', header: t('admin.department'), cell: (record: ShiftType) => record.departmentId && hasPermission(account.data, 'DEPARTMENT_VIEW') ? <Link className="resource-link" to={paths.departmentDetail(record.departmentId)}>{record.departmentName}</Link> : displayValue(record.departmentName) },
    { key: 'start', header: t('shiftTypes.startUtc'), cell: (record: ShiftType) => displayValue(record.startTime) },
    { key: 'duration', header: t('admin.durationInMinutes'), cell: (record: ShiftType) => displayValue(record.durationMinutes) },
    { key: 'active', header: t('admin.active'), cell: (record: ShiftType) => <Badge tone={record.active ? 'success' : 'neutral'}>{t(record.active ? 'admin.active' : 'employees.inactive')}</Badge> },
    ...(canManageShiftTypes(account.data) ? [{ key: 'actions', header: t('departments.actions'), cell: (record: ShiftType) => canManageShiftType(account.data, record) ? <div className="resource-actions">
      <Button size="sm" variant="secondary" aria-label={t('shiftTypes.editNamed', { name: record.name })} onClick={() => { setSuccess(null); setSelected({ kind: 'edit', record }); }}>{t('admin.editRecord')}</Button>
      <Button size="sm" variant="ghost" onClick={() => { setSuccess(null); setSelected({ kind: record.active ? 'deactivate' : 'activate', record }); }}>{t(record.active ? 'shiftTypes.deactivateAction' : 'shiftTypes.activateAction')}</Button>
      <Button size="sm" variant="ghost" aria-label={t('shiftTypes.deleteNamed', { name: record.name })} onClick={() => { setSuccess(null); setSelected({ kind: 'delete', record }); }}>{t('departments.deleteAction')}</Button>
    </div> : null }] : []),
  ];
  return <>
    <PageHeader eyebrow={t('navigation.organization')} title={t('navigation.shiftTypes')} description={t('shiftTypes.description')}
      actions={canCreateShiftType(account.data) && <Button onClick={() => { setSuccess(null); setCreating(true); }}>{t('shiftTypes.createAction')}</Button>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} values={values} fields={[
      { name: 'name', label: t('admin.name') },
      { name: 'departmentId', label: t('admin.department'), type: 'select', options: (departments.data ?? []).filter(department => canViewShiftTypeDepartment(account.data, department.id)).map(department => ({ value: String(department.id), label: department.name ?? '' })) },
      { name: 'active', label: t('admin.active'), type: 'select', options: [{ value: 'true', label: t('admin.active') }, { value: 'false', label: t('employees.inactive') }] },
    ]} onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }))} /></Card>
    {departments.isError && <Alert>{t('employees.departmentChoicesFailed')}</Alert>}
    {!allowed ? <Alert tone="error">{t('shiftTypes.departmentUnavailable')}</Alert> : <>
      <div className="resource-heading"><p role="status">{query.isPending ? t('common.loadingRecords') : t('shiftTypes.count', { count: query.data?.totalElements ?? 0 })}</p>
        <Button variant="secondary" size="sm" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
      {query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} />
        : <div className="shift-types-table"><DataTable caption={t('navigation.shiftTypes')} columns={columns} rows={query.data?.content ?? []} rowKey={record => record.id!} loading={query.isPending} emptyMessage={t('shiftTypes.empty')} /></div>}
      <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>
        {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
      </SelectField><Pagination page={request.page!} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
        onPageChange={page => setParams(updateListParams(params, { page }))} /></div>
    </>}
    {creating && <ShiftTypeFormDialog departmentId={request.departmentId} onClose={() => setCreating(false)} onSaved={() => setSuccess(t('shiftTypes.saved'))} />}
    {selected?.kind === 'edit' ? <ShiftTypeFormDialog record={selected.record} onClose={() => setSelected(null)} onSaved={() => setSuccess(t('shiftTypes.saved'))} />
      : selected && <ShiftTypeActionDialog record={selected.record} action={selected.kind} onClose={() => setSelected(null)} onSaved={() => setSuccess(t(selected.kind === 'delete' ? 'shiftTypes.deleted' : 'shiftTypes.statusUpdated'))} />}
  </>;
}
