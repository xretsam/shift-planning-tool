import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Badge } from '../../shared/components/ui/Badge';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { EmployeeFormDialog } from '../../features/employees/components/EmployeeFormDialog';
import { EmployeeRoles } from '../../features/employees/components/EmployeeRoles';
import { EmployeeAssignments } from '../../features/employees/components/EmployeeAssignments';
import { useEmployeeMutation } from '../../features/employees/api/useEmployeeMutation';
import { canEditEmployee, canChangeEmployeeStatus, employeeError } from '../../features/employees/model/employees';
import { ContractList } from '../../features/contracts/components/ContractList';
import { ActiveContractPanel } from '../../features/contracts/components/ActiveContractPanel';
import { hasPermission } from '../../app/session/authorization';

export function UserDetailPage() {
  const { t } = useTranslation();
  const id = routeId(useParams().userId);
  const query = useResourceDetail('users', id ?? 0);
  const account = useCurrentUser();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const mutation = useEmployeeMutation(() => { setConfirming(false); setSuccess(t('employees.statusUpdated')); });
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const employee = query.data;
  const statusAllowed = canChangeEmployeeStatus(account.data, employee, !employee.active);
  const fields = [['fullName', employee.fullName], ['givenName', employee.givenName], ['familyName', employee.familyName], ['email', employee.email],
    ['personnelId', employee.personnelId], ['jobTitle', employee.jobTitle], ['preferredLanguage', employee.preferredLanguage]] as const;
  return <>
    <PageHeader eyebrow={t('navigation.employees')} title={employee.fullName ?? t('account.employee')} description={employee.jobTitle}
      actions={<Link className="button button--secondary button--md" to={paths.users}>{t('employees.backToList')}</Link>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="resource-section"><div className="resource-heading"><h2>{t('account.accountDetails')}</h2><Badge tone={employee.active ? 'success' : 'neutral'}>{t(employee.active ? 'admin.active' : 'employees.inactive')}</Badge></div>
      <dl className="resource-details">{fields.map(([field, value]) => <div key={field}><dt>{t(`fields.${field}`)}</dt><dd>{displayValue(value, field)}</dd></div>)}
        <div><dt>{t('admin.department')}</dt><dd>{employee.departmentId && hasPermission(account.data, 'DEPARTMENT_VIEW') ? <Link className="resource-link" to={paths.departmentDetail(employee.departmentId)}>{employee.departmentName}</Link> : displayValue(employee.departmentName)}</dd></div>
      </dl>
      <div className="resource-actions">{canEditEmployee(account.data, employee) && <Button variant="secondary" onClick={() => { setSuccess(null); setEditing(true); }}>{t('employees.editAction')}</Button>}
        {statusAllowed && <Button variant="secondary" onClick={() => { mutation.reset(); setConfirming(true); }}>{t(employee.active ? 'admin.deactivateAccount' : 'admin.activateAccount')}</Button>}
      </div>
    </Card>
    <EmployeeRoles employee={employee} />
    <ActiveContractPanel employee={employee} />
    <ContractList employee={employee} />
    <EmployeeAssignments employee={employee} />
    {editing && <EmployeeFormDialog employee={employee} onClose={() => setEditing(false)} onSaved={() => setSuccess(t('employees.saved'))} />}
    {confirming && <ConfirmDialog title={t(employee.active ? 'admin.deactivateAccount' : 'admin.activateAccount')}
      description={t(employee.active ? 'employees.deactivateDescription' : 'employees.activateDescription', { name: employee.fullName })}
      hint={employee.active ? t('employees.changesAffectAssignments') : undefined} action={t(employee.active ? 'admin.deactivateAccount' : 'admin.activateAccount')}
      pending={mutation.isPending} allowed={statusAllowed} error={mutation.isError ? employeeError(mutation.error) : undefined}
      onClose={() => setConfirming(false)} onConfirm={() => mutation.mutate({ kind: employee.active ? 'deactivate' : 'activate', employee })} />}
  </>;
}
