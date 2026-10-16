import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { EmployeeDirectory } from '../../features/employees/components/EmployeeDirectory';
import { EmployeeFormDialog } from '../../features/employees/components/EmployeeFormDialog';
import { canCreateEmployee, canViewDepartmentMembers } from '../../features/employees/model/employees';

export function DepartmentDetailPage() {
  const { t } = useTranslation();
  const id = routeId(useParams().departmentId);
  const query = useResourceDetail('departments', id ?? 0);
  const account = useCurrentUser();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  return <>
    <PageHeader title={query.data.name ?? t('admin.department')}
      actions={<Link className="button button--secondary button--md" to={paths.departments}>{t('departments.backToList')}</Link>} />
    <div className="resource-heading"><h2>{t('departments.membersTitle')}</h2>
      {canCreateEmployee(account.data, id) && <Button onClick={() => setCreating(true)}>{t('employees.createAction')}</Button>}
    </div>
    {canViewDepartmentMembers(account.data, id) ? <EmployeeDirectory departmentId={id} /> : <Alert>{t('employees.membersUnavailable')}</Alert>}
    {creating && <EmployeeFormDialog departmentId={id} onClose={() => setCreating(false)} onSaved={employee => navigate(paths.userDetail(employee.id!))} />}
  </>;
}
