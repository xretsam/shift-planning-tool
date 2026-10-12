import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Button } from '../../shared/components/ui/Button';
import { EmployeeDirectory } from '../../features/employees/components/EmployeeDirectory';
import { EmployeeFormDialog } from '../../features/employees/components/EmployeeFormDialog';
import { canCreateEmployee } from '../../features/employees/model/employees';

export function UsersPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  return <>
    <PageHeader eyebrow={t('navigation.organization')} title={t('navigation.employees')} description={t('employees.description')}
      actions={canCreateEmployee(account.data) && <Button onClick={() => setCreating(true)}>{t('employees.createAction')}</Button>} />
    <EmployeeDirectory />
    {creating && <EmployeeFormDialog onClose={() => setCreating(false)} onSaved={employee => navigate(paths.userDetail(employee.id!))} />}
  </>;
}
