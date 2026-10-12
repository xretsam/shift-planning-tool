import { validationMessage, valueLabel } from '../../../shared/i18n/messages';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { canReadResource } from '../../../app/session/resourceAccess';
import { hasPermission, type Permission } from '../../../app/session/authorization';
import { retryApiQuery } from '../../../app/api/resourceQueries';
import { Alert } from '../../../shared/components/ui/Alert';
import { TextField, SelectField, TextareaField } from '../../../shared/components/ui/FormField';
import { getAllRecords } from '../api/adminDataApi';
import { getFormValues, getResource, permissions, type AdminRecord, type FieldValue, type ResourceDefinition } from '../model/resources';
import { canEditRecordField } from '../model/access';

interface RecordEditorProps {
  resource: ResourceDefinition;
  record: AdminRecord;
  formId: string;
  pending: boolean;
  errors: Record<string, string>;
  sessionKey: string;
  onSubmit: (values: Record<string, unknown>) => void;
}

export function RecordEditor({ resource, record, formId, pending, errors, sessionKey, onSubmit }: RecordEditorProps) {
  const { t } = useTranslation();
  const api = useApiClient();
  const account = useCurrentUser();
  const [values, setValues] = useState(() => getFormValues(resource, record));
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const needsDepartments = resource.fields?.some(field => field.lookup === 'departments') && canReadResource(account.data, 'departments');
  const needsShiftTypes = resource.fields?.some(field => field.lookup === 'shift-types') && canReadResource(account.data, 'shift-types');
  const departments = useQuery({
    queryKey: ['admin-data', sessionKey, 'lookup', 'departments'],
    queryFn: ({ signal }) => getAllRecords(api, getResource('departments'), signal), enabled: needsDepartments, retry: retryApiQuery,
  });
  const shiftTypes = useQuery({
    queryKey: ['admin-data', sessionKey, 'lookup', 'shift-types'],
    queryFn: ({ signal }) => getAllRecords(api, getResource('shift-types'), signal), enabled: needsShiftTypes, retry: retryApiQuery,
  });
  const history = useQuery({
    queryKey: ['admin-data', sessionKey, 'assignment-history', record.id],
    queryFn: ({ signal }) => api.get<{ totalElements: number }>(`/api/shift-assignments?shiftId=${record.id}&size=1`, { signal }),
    enabled: resource.key === 'shifts' && canReadResource(account.data, 'shift-assignments'), staleTime: 0, retry: retryApiQuery,
  });
  const lookupLoading = (needsDepartments && departments.isPending) || (needsShiftTypes && shiftTypes.isPending)
    || (resource.key === 'shifts' && history.isPending);
  const lookupError = (needsDepartments && departments.error) || (needsShiftTypes && shiftTypes.error)
    || (resource.key === 'shifts' && history.error);

  function change(key: string, value: FieldValue) {
    setValues(previous => ({ ...previous, [key]: value }));
    setLocalErrors(previous => ({ ...previous, [key]: '' }));
  }

  return <form id={formId} onSubmit={event => {
    event.preventDefault();
    if (pending || lookupLoading || lookupError || !resource.schema) return;
    const result = resource.schema.safeParse(values);
    if (!result.success) {
      setLocalErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0] ?? ''), validationMessage(issue.message)])));
      return;
    }
    setLocalErrors({});
    onSubmit(result.data);
  }}>
    {(resource.key === 'users' || resource.key === 'contracts') && <Alert>
      {t("admin.changesToAccountStatusDepartmentOrContractEligibilityCan")}</Alert>}
    {resource.key === 'shifts' && <p className="field-hint editor-note">{t("admin.timingChangesDependOnShiftStateAndAssignmentHistory")}</p>}
    {lookupLoading && <p role="status" className="field-hint editor-note">{t("admin.loadingAvailableChoices")}</p>}
    {Boolean(lookupError) && <Alert tone="error">{t("admin.unableToLoadEditingChoicesCloseTheDialogAnd")}</Alert>}
    <fieldset className="editor-fields" disabled={pending || Boolean(lookupLoading) || Boolean(lookupError)}>
      {(resource.fields ?? []).map(field => {
        const error = localErrors[field.key] ?? (errors[field.key] ? validationMessage(errors[field.key]) : undefined);
        const value = values[field.key];
        const timingLocked = resource.key === 'shifts'
          && ((field.key === 'shiftTypeId' && record.status !== 'DRAFT')
            || (['shiftTypeId', 'date'].includes(field.key) && (history.data?.totalElements ?? 0) > 0));
        const accessLocked = !canEditRecordField(account.data, resource, record, field.key)
          || Boolean(field.lookup && !canReadResource(account.data, field.lookup));
        const hint = accessLocked ? t('access.actionDenied') : timingLocked ? t("admin.lockedByShiftStateOrAssignmentHistory") : field.hint ? t(field.hint) : undefined;
        if (field.type === 'checkbox') return <div className="checkbox-field" key={field.key}>
          <label><input type="checkbox" checked={Boolean(value)} onChange={event => change(field.key, event.target.checked)} />{t(field.label)}</label>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>;
        if (field.type === 'permissions') return <fieldset key={field.key} className="permission-fields">
          <legend>{t(field.label)}</legend>
          <div className="permission-grid">{permissions.map(permission => <label key={permission}>
            <input type="checkbox" disabled={!hasPermission(account.data, permission as Permission)} checked={Array.isArray(value) && value.includes(permission)} onChange={event => {
              const selected = Array.isArray(value) ? value : [];
              change(field.key, event.target.checked ? [...selected, permission] : selected.filter(entry => entry !== permission));
            }} />{valueLabel(permission)}
          </label>)}</div>{error && <p className="field-error" role="alert">{error}</p>}
        </fieldset>;
        const props = { label: t(field.label), name: field.key, required: field.required, hint, error,
          value: String(value ?? ''), disabled: timingLocked || accessLocked,
          onChange: (event: { target: { value: string } }) => change(field.key, event.target.value) };
        if (field.type === 'select') {
          const lookup = field.lookup === 'departments' ? departments.data : shiftTypes.data;
          const choices = lookup?.filter(entry => field.lookup === 'departments'
            ? hasPermission(account.data, 'SYSTEM_ADMIN') || hasPermission(account.data, 'USER_VIEW_ALL') || entry.id === account.data?.departmentId
            : entry.id === record.shiftTypeId || (entry.departmentId === record.departmentId && entry.active === true));
          return <SelectField key={field.key} {...props}>
            <option value="">{t("admin.chooseField", { field: t(field.label) })}</option>
            {field.lookup ? <>
              {choices?.map(entry => <option key={entry.id} value={entry.id}>{t("admin.choiceId", { name: String(entry.name), id: entry.id })}</option>)}
              {value && !choices?.some(entry => String(entry.id) === value) && <option value={String(value)}>{t("admin.currentSelectionId", { id: String(value) })}</option>}
            </> : field.options?.map(option => <option key={option} value={option}>{valueLabel(option)}</option>)}
          </SelectField>;
        }
        if (field.type === 'textarea') return <TextareaField key={field.key} {...props} maxLength={field.maxLength} className="editor-textarea" />;
        const max = resource.key === 'roles' && ['managementLevel', 'maxAssignableRoleLevel'].includes(field.key)
          ? account.data?.maxAssignableRoleLevel : field.max;
        return <TextField key={field.key} {...props} type={field.type ?? 'text'} min={field.min} max={max}
          maxLength={field.maxLength} step={field.type === 'time' ? 1 : field.type === 'number' ? 1 : undefined} />;
      })}
    </fieldset>
  </form>;
}
