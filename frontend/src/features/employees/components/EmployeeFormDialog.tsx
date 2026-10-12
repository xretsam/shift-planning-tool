import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { TextField, SelectField } from '../../../shared/components/ui/FormField';
import { Alert } from '../../../shared/components/ui/Alert';
import { validationMessage } from '../../../shared/i18n/messages';
import { supportedLanguageCodes } from '../../../shared/i18n/languages';
import { DepartmentSelect } from '../../departments/components/DepartmentSelect';
import { employeeSchema, employeeDefaults, canCreateEmployee, canEditEmployee, canEditEmployeeField, employeeUpdate, employeeError, type Employee, type EmployeeValues } from '../model/employees';
import { useEmployeeMutation } from '../api/useEmployeeMutation';

export function EmployeeFormDialog({ employee, departmentId, onClose, onSaved }: { employee?: Employee; departmentId?: number; onClose: () => void; onSaved: (employee: Employee) => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const formId = useId();
  const form = useForm<EmployeeValues>({ resolver: zodResolver(employeeSchema), defaultValues: employeeDefaults(employee, account.data, departmentId) });
  const values = useWatch({ control: form.control });
  const allowed = employee ? canEditEmployee(account.data, employee) : canCreateEmployee(account.data);
  const unchanged = employee && account.data && !Object.keys(employeeUpdate(account.data, employee, values as EmployeeValues)).length;
  const mutation = useEmployeeMutation(result => { if (result) { onSaved(result); onClose(); } }, error => {
    if (error instanceof ApiError) for (const [field, message] of Object.entries(error.validationErrors)) {
      if (field in employeeSchema.shape) form.setError(field as keyof EmployeeValues, { message }, { shouldFocus: true });
    }
  });
  const locked = (field: string) => mutation.isPending || (employee ? !canEditEmployeeField(account.data, employee, field) : !allowed);
  const feedback = (field: keyof EmployeeValues) => form.formState.errors[field]?.message ? validationMessage(form.formState.errors[field]!.message!) : undefined;
  return <Dialog open title={t(employee ? 'employees.editTitle' : 'employees.createTitle')} description={t('employees.formDescription')} busy={mutation.isPending} onClose={onClose}
    footer={<><Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!allowed || Boolean(unchanged)}>{t(employee ? 'common.saveChanges' : 'employees.createAction')}</Button></>}>
    <form id={formId} className="resource-form" noValidate onSubmit={form.handleSubmit(parsed => {
      if (!allowed || mutation.isPending) return;
      mutation.mutate(employee ? { kind: 'update', employee, values: parsed } : { kind: 'create', values: parsed });
    })}>
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{employeeError(mutation.error)}</Alert>}
      {employee && <Alert>{t('employees.changesAffectAssignments')}</Alert>}
      <TextField {...form.register('fullName')} label={t('admin.fullName')} required maxLength={200} autoFocus disabled={locked('fullName')} error={feedback('fullName')} />
      <TextField {...form.register('email')} label={t('admin.email')} type="email" required maxLength={255} disabled={locked('email')} error={feedback('email')} />
      <TextField {...form.register('givenName')} label={t('admin.givenName')} maxLength={100} disabled={locked('givenName')} error={feedback('givenName')} />
      <TextField {...form.register('familyName')} label={t('admin.familyName')} maxLength={100} disabled={locked('familyName')} error={feedback('familyName')} />
      <TextField {...form.register('personnelId', { valueAsNumber: true })} label={t('admin.personnelId')} type="number" step={1} required disabled={locked('personnelId')} error={feedback('personnelId')} />
      <DepartmentSelect {...form.register('departmentId', { valueAsNumber: true })} label={t('admin.department')} value={Number.isFinite(values.departmentId) ? values.departmentId : ''} currentName={employee?.departmentName}
        required disabled={locked('departmentId')} error={feedback('departmentId')} />
      <TextField {...form.register('jobTitle')} label={t('admin.jobTitle')} required maxLength={100} disabled={locked('jobTitle')} error={feedback('jobTitle')} />
      <SelectField {...form.register('preferredLanguage')} label={t('account.preferredLanguage')} disabled={locked('preferredLanguage')} error={feedback('preferredLanguage')}>
        {supportedLanguageCodes.map(language => <option key={language} value={language}>{t(`languages.${language}`)}</option>)}
        {employee?.preferredLanguage && !supportedLanguageCodes.some(language => language === employee.preferredLanguage) && <option value={employee.preferredLanguage}>{employee.preferredLanguage}</option>}
      </SelectField>
      {!employee && <SelectField {...form.register('active', { setValueAs: value => value === true || value === 'true' })} label={t('admin.accountStatus')} disabled={mutation.isPending}>
        <option value="true">{t('admin.active')}</option><option value="false">{t('employees.inactive')}</option>
      </SelectField>}
    </form>
  </Dialog>;
}
