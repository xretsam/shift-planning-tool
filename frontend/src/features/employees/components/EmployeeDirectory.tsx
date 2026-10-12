import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceList, useResourceOptions } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { paths } from '../../../app/router/paths';
import { hasPermission } from '../../../app/session/authorization';
import { updateListParams } from '../../../shared/api/listState';
import { Card } from '../../../shared/components/ui/Card';
import { FilterForm, type FilterField } from '../../../shared/components/ui/FilterForm';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { SelectField } from '../../../shared/components/ui/FormField';
import { Pagination } from '../../../shared/components/ui/Pagination';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { Alert } from '../../../shared/components/ui/Alert';
import { displayValue } from '../../../shared/i18n/messages';
import { roleLabel } from '../../account/model/profile';
import { employeeListRequest, canViewDepartmentMembers, globalEmployeeScope, type Employee } from '../model/employees';

export function EmployeeDirectory({ departmentId }: { departmentId?: number }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const request = useMemo(() => employeeListRequest(params, departmentId), [params, departmentId]);
  const allowed = hasPermission(account.data, 'USER_VIEW') && (request.departmentId === undefined || canViewDepartmentMembers(account.data, request.departmentId));
  const query = useResourceList('users', request, allowed);
  const departments = useResourceOptions('departments', {});
  const roles = useResourceOptions('roles', {});
  const fields: FilterField[] = [
    { name: 'fullName', label: t('admin.employeeName') }, { name: 'email', label: t('admin.email') },
    { name: 'personnelId', label: t('admin.personnelId'), type: 'number' },
    ...(!departmentId ? [{ name: 'departmentId', label: t('admin.department'), type: 'select' as const,
      options: (departments.data ?? []).filter(department => globalEmployeeScope(account.data) || department.id === account.data?.departmentId).map(department => ({ value: String(department.id), label: department.name ?? '' })) }] : []),
    { name: 'active', label: t('admin.accountStatus'), type: 'select', options: [{ value: 'true', label: t('admin.active') }, { value: 'false', label: t('employees.inactive') }] },
    { name: 'roleName', label: t('admin.role'), type: 'select', options: (roles.data ?? []).map(role => ({ value: role.name ?? '', label: roleLabel(role.name ?? '') })) },
    { name: 'preferredLanguage', label: t('account.preferredLanguage') },
  ];
  const values = Object.fromEntries(fields.map(field => [field.name, params.get(field.name) ?? '']));
  useEffect(() => {
    if (query.data && request.page! > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
  }, [query.data, request.page, params, setParams]);
  const columns = [
    { key: 'name', header: t('account.employee'), cell: (employee: Employee) => <Link className="resource-link" to={paths.userDetail(employee.id!)}>{displayValue(employee.fullName)}</Link> },
    { key: 'email', header: t('admin.email'), cell: (employee: Employee) => displayValue(employee.email) },
    { key: 'department', header: t('admin.department'), cell: (employee: Employee) => employee.departmentId && hasPermission(account.data, 'DEPARTMENT_VIEW')
      ? <Link className="resource-link" to={paths.departmentDetail(employee.departmentId)}>{displayValue(employee.departmentName)}</Link> : displayValue(employee.departmentName) },
    { key: 'jobTitle', header: t('admin.jobTitle'), cell: (employee: Employee) => displayValue(employee.jobTitle) },
    { key: 'status', header: t('admin.accountStatus'), cell: (employee: Employee) => <Badge tone={employee.active ? 'success' : 'neutral'}>{t(employee.active ? 'admin.active' : 'employees.inactive')}</Badge> },
    { key: 'roles', header: t('admin.roles'), cell: (employee: Employee) => <div className="resource-badges">{employee.roles?.map(role => <Badge key={role}>{roleLabel(role)}</Badge>)}</div> },
  ];
  return <>
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} fields={fields} values={values}
      onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }))} /></Card>
    {departments.isError && <Alert>{t('employees.departmentChoicesFailed')}</Alert>}
    {roles.isError && <Alert>{t('employees.roleChoicesFailed')}</Alert>}
    {!allowed ? <Alert tone="error">{t('employees.membersUnavailable')}</Alert> : <>
      <div className="resource-heading"><p role="status">{query.isPending ? t('common.loadingRecords') : t('employees.count', { count: query.data?.totalElements ?? 0 })}</p>
        <Button variant="secondary" size="sm" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
      {query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} />
        : <DataTable caption={t('navigation.employees')} columns={columns} rows={query.data?.content ?? []} rowKey={employee => employee.id!} loading={query.isPending} emptyMessage={t('employees.empty')} />}
      <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>
        {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
      </SelectField><Pagination page={request.page!} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
        onPageChange={page => setParams(updateListParams(params, { page }))} /></div>
    </>}
  </>;
}
