import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { Alert } from '../../../shared/components/ui/Alert';
import { TextField, SelectField, TextareaField } from '../../../shared/components/ui/FormField';
import { getAllRecords } from '../api/adminDataApi';
import { getFormValues, getResource, permissions, type AdminRecord, type FieldValue, type ResourceDefinition } from '../model/resources';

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
  const api = useApiClient();
  const [values, setValues] = useState(() => getFormValues(resource, record));
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const needsDepartments = resource.fields?.some(field => field.lookup === 'departments');
  const needsShiftTypes = resource.fields?.some(field => field.lookup === 'shift-types');
  const departments = useQuery({
    queryKey: ['admin-data', sessionKey, 'lookup', 'departments'],
    queryFn: ({ signal }) => getAllRecords(api, getResource('departments'), signal), enabled: needsDepartments,
  });
  const shiftTypes = useQuery({
    queryKey: ['admin-data', sessionKey, 'lookup', 'shift-types'],
    queryFn: ({ signal }) => getAllRecords(api, getResource('shift-types'), signal), enabled: needsShiftTypes,
  });
  const history = useQuery({
    queryKey: ['admin-data', sessionKey, 'assignment-history', record.id],
    queryFn: ({ signal }) => api.get<{ totalElements: number }>(`/api/shift-assignments?shiftId=${record.id}&size=1`, { signal }),
    enabled: resource.key === 'shifts', staleTime: 0,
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
      setLocalErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0] ?? ''), issue.message])));
      return;
    }
    setLocalErrors({});
    onSubmit(result.data);
  }}>
    {(resource.key === 'users' || resource.key === 'contracts') && <Alert>
      Changes to account status, department, or contract eligibility can cancel future assignments.
    </Alert>}
    {resource.key === 'shifts' && <p className="field-hint editor-note">Timing changes depend on shift state and assignment history. The backend checks eligibility again when saving.</p>}
    {lookupLoading && <p role="status" className="field-hint editor-note">Loading available choices…</p>}
    {lookupError && <Alert tone="error">Unable to load editing choices. Close the dialog and try again.</Alert>}
    <fieldset className="editor-fields" disabled={pending || Boolean(lookupLoading) || Boolean(lookupError)}>
      {(resource.fields ?? []).map(field => {
        const error = localErrors[field.key] ?? errors[field.key];
        const value = values[field.key];
        const timingLocked = resource.key === 'shifts'
          && ((field.key === 'shiftTypeId' && record.status !== 'DRAFT')
            || (['shiftTypeId', 'date'].includes(field.key) && (history.data?.totalElements ?? 0) > 0));
        const hint = timingLocked ? 'Locked by shift state or assignment history.' : field.hint;
        if (field.type === 'checkbox') return <div className="checkbox-field" key={field.key}>
          <label><input type="checkbox" checked={Boolean(value)} onChange={event => change(field.key, event.target.checked)} />{field.label}</label>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>;
        if (field.type === 'permissions') return <fieldset key={field.key} className="permission-fields">
          <legend>{field.label}</legend>
          <div className="permission-grid">{permissions.map(permission => <label key={permission}>
            <input type="checkbox" checked={Array.isArray(value) && value.includes(permission)} onChange={event => {
              const selected = Array.isArray(value) ? value : [];
              change(field.key, event.target.checked ? [...selected, permission] : selected.filter(entry => entry !== permission));
            }} />{permission.replaceAll('_', ' ').toLowerCase()}
          </label>)}</div>{error && <p className="field-error" role="alert">{error}</p>}
        </fieldset>;
        const props = { label: field.label, name: field.key, required: field.required, hint, error,
          value: String(value ?? ''), disabled: timingLocked,
          onChange: (event: { target: { value: string } }) => change(field.key, event.target.value) };
        if (field.type === 'select') {
          const lookup = field.lookup === 'departments' ? departments.data : shiftTypes.data;
          const choices = lookup?.filter(entry => field.lookup !== 'shift-types'
            || entry.id === record.shiftTypeId || (entry.departmentId === record.departmentId && entry.active === true));
          return <SelectField key={field.key} {...props}>
            <option value="">Choose {field.label.toLowerCase()}</option>
            {field.lookup ? <>
              {choices?.map(entry => <option key={entry.id} value={entry.id}>{String(entry.name)} (#{entry.id})</option>)}
              {value && !choices?.some(entry => String(entry.id) === value) && <option value={String(value)}>Current selection (#{String(value)})</option>}
            </> : field.options?.map(option => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}
          </SelectField>;
        }
        if (field.type === 'textarea') return <TextareaField key={field.key} {...props} maxLength={field.maxLength} className="editor-textarea" />;
        return <TextField key={field.key} {...props} type={field.type ?? 'text'} min={field.min} max={field.max}
          maxLength={field.maxLength} step={field.type === 'time' ? 1 : field.type === 'number' ? 1 : undefined} />;
      })}
    </fieldset>
  </form>;
}
