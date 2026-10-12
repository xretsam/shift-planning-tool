import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceDetail, useResourceOptions } from '../../../app/api/useResourceQueries';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { TextField, SelectField } from '../../../shared/components/ui/FormField';
import { validationMessage, errorMessage, valueLabel } from '../../../shared/i18n/messages';
import type { Employee } from '../../employees/model/employees';
import { useContractMutation } from '../api/useContractQueries';
import { contractDefaults, contractSchema, contractUpdate, contractTypes, contractStatuses, canManageContracts, contractError, type Contract, type ContractValues } from '../model/contracts';

export function ContractFormDialog({ contract, employee, onClose, onSaved }: { contract?: Contract; employee?: Employee; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const formId = useId();
  const form = useForm<ContractValues>({ resolver: zodResolver(contractSchema), defaultValues: contractDefaults(contract, employee?.id) });
  const values = useWatch({ control: form.control });
  const selectedId = Number.isSafeInteger(values.userId) && values.userId! > 0 ? values.userId! : 0;
  const owner = useResourceDetail('users', selectedId, selectedId > 0);
  const choices = useResourceOptions('users', {}, !contract && !employee);
  const target = owner.data ?? (employee?.id === selectedId ? employee : undefined);
  const allowed = Boolean(target) && canManageContracts(account.data, target);
  const unchanged = contract && !Object.keys(contractUpdate(contract, values as ContractValues)).length;
  const mutation = useContractMutation(() => { onSaved(); onClose(); }, error => {
    if (error instanceof ApiError) for (const [field, message] of Object.entries(error.validationErrors)) if (field in contractSchema.shape) form.setError(field as keyof ContractValues, { message }, { shouldFocus: true });
  });
  const feedback = (field: keyof ContractValues) => form.formState.errors[field]?.message ? validationMessage(form.formState.errors[field]!.message!) : undefined;
  const editable = !mutation.isPending && canManageContracts(account.data);
  return <Dialog open title={t(contract ? 'contracts.editTitle' : 'contracts.createTitle')} description={t('contracts.formDescription')} busy={mutation.isPending} onClose={onClose}
    footer={<><Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!allowed || Boolean(unchanged) || owner.isError}>{t(contract ? 'common.saveChanges' : 'contracts.createAction')}</Button></>}>
    <form id={formId} className="resource-form" noValidate onSubmit={form.handleSubmit(parsed => {
      if (!allowed || !target || mutation.isPending || owner.isError) return;
      mutation.mutate(contract ? { kind: 'update', contract, employee: target, values: parsed } : { kind: 'create', employee: target, values: parsed });
    })}>
      <Alert>{t('contracts.changesAffectAssignments')}</Alert>
      {mutation.isError && <Alert tone="error">{contractError(mutation.error)}</Alert>}
      {owner.isError && <Alert tone="error">{errorMessage(owner.error)}</Alert>}
      {choices.isError && !employee && !contract && <Alert tone="error">{t('contracts.employeeChoicesFailed')}<Button variant="ghost" onClick={() => { void choices.refetch(); }}>{t('common.retry')}</Button></Alert>}
      {target && !allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      <SelectField {...form.register('userId', { valueAsNumber: true })} label={t('account.employee')} value={selectedId || ''} required disabled={Boolean(employee || contract) || !editable} error={feedback('userId')}>
        <option value="">{t('contracts.chooseEmployee')}</option>
        {(choices.data ?? []).filter(candidate => canManageContracts(account.data, candidate)).map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.fullName}</option>)}
        {selectedId > 0 && !choices.data?.some(candidate => candidate.id === selectedId) && <option value={selectedId}>{target?.fullName || contract?.userFullName || selectedId}</option>}
      </SelectField>
      <SelectField {...form.register('contractType')} label={t('admin.contractType')} disabled={!editable} error={feedback('contractType')}>{contractTypes.map(type => <option key={type} value={type}>{valueLabel(type)}</option>)}</SelectField>
      <TextField {...form.register('weeklyDays', { valueAsNumber: true })} label={t('admin.daysPerWeek')} type="number" required min={1} max={7} step={1} disabled={!editable} error={feedback('weeklyDays')} />
      <TextField {...form.register('weeklyHours', { valueAsNumber: true })} label={t('admin.hoursPerWeek')} type="number" required min={1} max={168} step={1} disabled={!editable} error={feedback('weeklyHours')} />
      <TextField {...form.register('validFrom')} label={t('admin.validFrom')} type="date" required disabled={!editable} error={feedback('validFrom')} />
      <TextField {...form.register('validTo')} label={t('admin.validUntil')} type="date" required disabled={!editable} error={feedback('validTo')} />
      <SelectField {...form.register('status')} label={t('admin.status')} disabled={!editable} error={feedback('status')}>{contractStatuses.map(status => <option key={status} value={status}>{valueLabel(status)}</option>)}</SelectField>
    </form>
  </Dialog>;
}
