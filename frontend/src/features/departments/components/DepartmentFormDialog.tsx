import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '../../../shared/api/ApiClient';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { Button } from '../../../shared/components/ui/Button';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { TextField } from '../../../shared/components/ui/FormField';
import { Alert } from '../../../shared/components/ui/Alert';
import { validationMessage } from '../../../shared/i18n/messages';
import { useSaveDepartment } from '../api/useDepartmentMutations';
import { canManageDepartments, departmentSchema, departmentErrorMessage, type Department, type DepartmentValues, type DepartmentWrite } from '../model/departments';

interface DepartmentFormDialogProps {
  department?: Department;
  onClose: () => void;
  onSaved: (department: Department, operation: DepartmentWrite) => void;
}

export function DepartmentFormDialog({ department, onClose, onSaved }: DepartmentFormDialogProps) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const allowed = canManageDepartments(account.data);
  const formId = useId();
  const form = useForm<DepartmentValues>({ resolver: zodResolver(departmentSchema), defaultValues: { name: department?.name ?? '' } });
  const name = useWatch({ control: form.control, name: 'name' });
  const unchanged = Boolean(department) && name?.trim() === department?.name;
  const mutation = useSaveDepartment((updated, operation) => { onSaved(updated, operation); onClose(); }, error => {
    if (error instanceof ApiError && error.validationErrors.name) {
      form.setError('name', { message: error.validationErrors.name }, { shouldFocus: true });
    } else if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') {
      form.setError('name', { message: 'departments.duplicateName' }, { shouldFocus: true });
    }
  });

  return <Dialog open onClose={onClose} busy={mutation.isPending}
    title={t(department ? 'departments.renameTitle' : 'departments.createTitle')}
    description={t('departments.nameHint')}
    footer={<>
      <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!allowed || unchanged}>
        {t(department ? 'common.saveChanges' : 'departments.createAction')}
      </Button>
    </>}>
    <form id={formId} className="department-form" noValidate onSubmit={form.handleSubmit(values => {
      if (!allowed || mutation.isPending || unchanged) return;
      mutation.mutate(department ? { kind: 'rename', id: department.id!, name: values.name } : { kind: 'create', name: values.name });
    })}>
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{departmentErrorMessage(mutation.error, 'save')}</Alert>}
      <TextField label={t('departments.nameLabel')} {...form.register('name')} required autoFocus maxLength={100}
        disabled={mutation.isPending || !allowed} error={form.formState.errors.name?.message ? validationMessage(form.formState.errors.name.message) : undefined} />
    </form>
  </Dialog>;
}
