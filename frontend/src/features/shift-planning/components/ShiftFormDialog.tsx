import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceOptions } from '../../../app/api/useResourceQueries';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { SelectField, TextField, TextareaField } from '../../../shared/components/ui/FormField';
import { validationMessage } from '../../../shared/i18n/messages';
import { DepartmentSelect } from '../../departments/components/DepartmentSelect';
import { shiftTypeWindow } from '../../shift-types/model/shiftTypes';
import { useShiftMutation } from '../api/usePlanningMutation';
import { canCreateShift, canEditShift, fullStaffingScope, shiftEditLimits, shiftDefaults, shiftSchema, shiftUpdate, planningError, type Shift, type ShiftValues, type Assignment } from '../model/planning';
import { usePlanningClock } from './usePlanningClock';

export function ShiftFormDialog({ record, assignments, departmentId, date, onClose, onSaved }: {
  record?: Shift; assignments?: Assignment[]; departmentId?: number; date?: string; onClose: () => void; onSaved: () => void;
}) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const formId = useId();
  const form = useForm<ShiftValues>({ resolver: zodResolver(shiftSchema), defaultValues: shiftDefaults(record,
    departmentId && canCreateShift(account.data, departmentId) ? departmentId : account.data?.departmentId, date) });
  const values = useWatch({ control: form.control });
  const department = Number.isSafeInteger(values.departmentId) && values.departmentId! > 0 ? values.departmentId : undefined;
  const types = useResourceOptions('shift-types', { departmentId: department, active: true, sort: ['name,asc', 'id,asc'] }, Boolean(department && canCreateShift(account.data, department)));
  const choices = (types.data ?? []).filter(type => type.departmentId === department && type.active);
  const selected = choices.find(type => type.id === values.shiftTypeId);
  const limits = record ? shiftEditLimits(account.data, record, assignments) : undefined;
  const timingLocked = Boolean(limits && !limits.canChangeDate);
  const typeLocked = Boolean(limits && !limits.canChangeType);
  const usingSnapshot = record && record.shiftTypeId === values.shiftTypeId;
  const preview = shiftTypeWindow(usingSnapshot ? record.startTime : selected?.startTime, usingSnapshot ? record.durationMinutes : selected?.durationMinutes);
  const allowed = record ? canEditShift(account.data, record, now) : canCreateShift(account.data, department);
  const minimumWorkers = limits?.minimumWorkers ?? 1;
  const unchanged = record && !Object.keys(shiftUpdate(record, values as ShiftValues)).length;
  const mutation = useShiftMutation(() => { onSaved(); onClose(); }, error => {
    if (error instanceof ApiError) for (const [field, message] of Object.entries(error.validationErrors)) {
      if (field in shiftSchema.shape) form.setError(field as keyof ShiftValues, { message }, { shouldFocus: true });
    }
  });
  const locked = mutation.isPending || !allowed;
  const feedback = (field: keyof ShiftValues) => form.formState.errors[field]?.message ? validationMessage(form.formState.errors[field]!.message!) : undefined;
  return <Dialog open title={t(record ? 'planning.editTitle' : 'planning.createTitle')} description={t('planning.formDescription')} busy={mutation.isPending} onClose={onClose}
    footer={<><Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!allowed || Boolean(unchanged) || !record && (!selected || types.isFetching)}>{t(record ? 'common.saveChanges' : 'planning.create')}</Button></>}>
    <form id={formId} className="resource-form" noValidate onSubmit={form.handleSubmit(parsed => {
      if (!allowed || mutation.isPending) return;
      if (parsed.requiredWorkers < minimumWorkers) { form.setError('requiredWorkers', { message: t('planning.minimumWorkers', { count: minimumWorkers }) }); return; }
      if (!record || parsed.shiftTypeId !== record.shiftTypeId) {
        if (!selected || selected.id !== parsed.shiftTypeId || selected.departmentId !== parsed.departmentId || !selected.active || types.isFetching) {
          form.setError('shiftTypeId', { message: 'planning.chooseType' }); return;
        }
      }
      if (record && ((timingLocked && parsed.date !== record.date) || (typeLocked && parsed.shiftTypeId !== record.shiftTypeId))) return;
      mutation.mutate(record ? { kind: 'update', record, values: parsed } : { kind: 'create', values: parsed });
    })}>
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{planningError(mutation.error)}</Alert>}
      {types.isError && <Alert tone="error">{t('planning.typesFailed')} <Button variant="ghost" size="sm" onClick={() => { void types.refetch(); }}>{t('admin.refresh')}</Button></Alert>}
      {department && types.isSuccess && choices.length === 0 && <Alert>{t('planning.noActiveTypes')}</Alert>}
      {record && <Alert>{t(assignments === undefined || !fullStaffingScope(account.data, record.departmentId) ? 'planning.historyUnavailable' : timingLocked ? 'planning.historyLocksTiming' : record.status === 'DRAFT' ? 'planning.editDraftHint' : 'planning.editPublishedHint')}</Alert>}
      <DepartmentSelect {...form.register('departmentId', { valueAsNumber: true })} value={department ?? ''} label={t('admin.department')} currentName={record?.departmentName}
        canSelectDepartment={id => canCreateShift(account.data, id)} required disabled={locked || Boolean(record)} error={feedback('departmentId')}
        onChange={event => { form.setValue('departmentId', Number(event.target.value) || NaN); form.setValue('shiftTypeId', NaN); }} />
      <SelectField {...form.register('shiftTypeId', { valueAsNumber: true })} value={Number.isFinite(values.shiftTypeId) ? values.shiftTypeId : ''} label={t('admin.shiftType')} required
        disabled={locked || typeLocked || types.isPending || !department} error={feedback('shiftTypeId')}>
        <option value="">{t('planning.chooseType')}</option>
        {choices.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
        {record && !choices.some(type => type.id === record.shiftTypeId) && <option value={record.shiftTypeId}>{record.shiftTypeName}</option>}
      </SelectField>
      <TextField {...form.register('date')} label={t('planning.date')} type="date" required disabled={locked || timingLocked} error={feedback('date')} />
      <TextField {...form.register('requiredWorkers', { valueAsNumber: true })} label={t('admin.requiredWorkers')} type="number" min={minimumWorkers} max={2147483647} step={1} required disabled={locked}
        error={feedback('requiredWorkers')} hint={t('planning.minimumWorkers', { count: minimumWorkers })} />
      <TextareaField {...form.register('note')} label={t('planning.note')} maxLength={500} disabled={locked} error={feedback('note')} className="planning-note" />
      {preview && <p className="resource-description">{t(preview.nextDay ? 'shiftTypes.windowNextDay' : 'shiftTypes.windowSameDay', { start: usingSnapshot ? record.startTime : selected?.startTime, end: preview.endTime })}</p>}
    </form>
  </Dialog>;
}
