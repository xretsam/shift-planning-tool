import type { SelectHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { useResourceOptions } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { SelectField } from '../../../shared/components/ui/FormField';
import { globalEmployeeScope } from '../../employees/model/employees';

export function DepartmentSelect({ label, error, currentName, canSelectDepartment, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string; error?: string; currentName?: string; canSelectDepartment?: (id: number) => boolean;
}) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const query = useResourceOptions('departments', {});
  const selected = Number(props.value ?? props.defaultValue);
  const options = (query.data ?? []).filter(department => canSelectDepartment ? canSelectDepartment(department.id!) : globalEmployeeScope(account.data) || department.id === account.data?.departmentId);
  const fallbackId = Number.isSafeInteger(selected) && selected > 0 ? selected : account.data?.departmentId;
  return <SelectField {...props} label={label} error={error} hint={query.isError ? t('employees.departmentChoicesFailed') : undefined}>
    <option value="">{t('admin.chooseADepartment')}</option>
    {options.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
    {fallbackId && !options.some(department => department.id === fallbackId) && <option value={fallbackId}>
      {currentName || (fallbackId === account.data?.departmentId ? account.data?.departmentName : undefined) || t('admin.currentSelectionId', { id: fallbackId })}
    </option>}
  </SelectField>;
}
