import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { TextField, TextareaField, SelectField } from '../../../shared/components/ui/FormField';
import { Alert } from '../../../shared/components/ui/Alert';
import { validationMessage } from '../../../shared/i18n/messages';
import { DepartmentSelect } from '../../departments/components/DepartmentSelect';
import { useShiftTypeMutation } from '../api/useShiftTypeMutation';
import { ShiftTypeAppearance } from './ShiftTypeAppearance';
import { shiftTypeSchema, shiftTypeDefaults, shiftTypeUpdate, shiftTypeWindow, shiftTypeError, canManageShiftType, canCreateShiftType, type ShiftType, type ShiftTypeValues } from '../model/shiftTypes';

export function ShiftTypeFormDialog({ record, departmentId, onClose, onSaved }: { record?: ShiftType; departmentId?: number; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const formId = useId();
  const initialDepartment = departmentId !== undefined && canCreateShiftType(account.data, departmentId) ? departmentId : account.data?.departmentId;
  const form = useForm<ShiftTypeValues>({ resolver: zodResolver(shiftTypeSchema), defaultValues: shiftTypeDefaults(record, initialDepartment) });
  const values = useWatch({ control: form.control });
  const allowed = record ? canManageShiftType(account.data, record) : canCreateShiftType(account.data);
  const unchanged = record && !Object.keys(shiftTypeUpdate(record, values as ShiftTypeValues)).length;
  const window = shiftTypeWindow(values.startTime, values.durationMinutes);
  const mutation = useShiftTypeMutation(() => { onSaved(); onClose(); }, error => {
    if (error instanceof ApiError) for (const [field, message] of Object.entries(error.validationErrors)) if (field in shiftTypeSchema.shape) form.setError(field as keyof ShiftTypeValues, { message }, { shouldFocus: true });
    if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') form.setError('name', { message: 'shiftTypes.duplicateName' }, { shouldFocus: true });
  });
  const feedback = (field: keyof ShiftTypeValues) => form.formState.errors[field]?.message ? validationMessage(form.formState.errors[field]!.message!) : undefined;
  const locked = mutation.isPending || !allowed;
  return <Dialog open title={t(record ? 'shiftTypes.editTitle' : 'shiftTypes.createTitle')} description={t('shiftTypes.formDescription')} busy={mutation.isPending} onClose={onClose}
    footer={<><Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!allowed || Boolean(unchanged)}>{t(record ? 'common.saveChanges' : 'shiftTypes.createAction')}</Button></>}>
    <form id={formId} className="resource-form" noValidate onSubmit={form.handleSubmit(parsed => {
      if (!allowed || mutation.isPending) return;
      mutation.mutate(record ? { kind: 'update', record, values: parsed } : { kind: 'create', values: parsed });
    })}>
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{shiftTypeError(mutation.error)}</Alert>}
      {record && <Alert>{t('shiftTypes.timingChanges')}</Alert>}
      <TextField {...form.register('name')} label={t('admin.name')} autoFocus required maxLength={100} disabled={locked} error={feedback('name')} />
      <DepartmentSelect {...form.register('departmentId', { valueAsNumber: true })} label={t('admin.department')}
        value={Number.isFinite(values.departmentId) ? values.departmentId : ''} currentName={record?.departmentName} required disabled={locked || Boolean(record)}
        canSelectDepartment={id => canCreateShiftType(account.data, id)} error={feedback('departmentId')} />
      <TextField {...form.register('startTime')} label={t('admin.startTime')} type="time" step={1} required disabled={locked} hint={t('admin.utcStartTimeHint')} error={feedback('startTime')} />
      <TextField {...form.register('durationMinutes', { valueAsNumber: true })} label={t('admin.durationInMinutes')} type="number" min={1} max={1440} step={1} required disabled={locked} error={feedback('durationMinutes')} />
      <TextField {...form.register('colorCode')} label={t('admin.colorCode')} maxLength={20} disabled={locked} hint={t('shiftTypes.colorHint')} error={feedback('colorCode')} />
      {!record && <SelectField {...form.register('active', { setValueAs: value => value === true || value === 'true' })} label={t('admin.active')} disabled={locked}>
        <option value="true">{t('admin.active')}</option><option value="false">{t('employees.inactive')}</option>
      </SelectField>}
      <TextareaField {...form.register('description')} label={t('admin.description')} maxLength={255} disabled={locked} error={feedback('description')} className="shift-type-description" />
      <div className="shift-type-preview"><ShiftTypeAppearance name={values.name || t('shiftTypes.preview')} colorCode={values.colorCode} />
        {window && <p className="field-hint">{t(window.nextDay ? 'shiftTypes.windowNextDay' : 'shiftTypes.windowSameDay', { start: values.startTime, end: window.endTime })}</p>}
      </div>
    </form>
  </Dialog>;
}
