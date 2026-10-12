import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { useDeleteDepartment } from '../api/useDepartmentMutations';
import { canManageDepartments, departmentErrorMessage, type Department } from '../model/departments';

interface DeleteDepartmentDialogProps {
  department: Department;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteDepartmentDialog({ department, onClose, onDeleted }: DeleteDepartmentDialogProps) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const allowed = canManageDepartments(account.data);
  const mutation = useDeleteDepartment(() => { onDeleted(); onClose(); });
  return <Dialog open onClose={onClose} busy={mutation.isPending} title={t('departments.deleteTitle')}
    description={t('departments.deleteDescription', { name: department.name })}
    footer={<>
      <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button variant="danger" loading={mutation.isPending} disabled={!allowed} onClick={() => mutation.mutate(department.id!)}>
        {t('departments.deleteAction')}
      </Button>
    </>}>
    <div className="department-form">
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{departmentErrorMessage(mutation.error, 'delete')}</Alert>}
      <p className="field-hint">{t('departments.deleteHint')}</p>
    </div>
  </Dialog>;
}
