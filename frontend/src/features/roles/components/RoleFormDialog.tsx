import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { hasPermission } from '../../../app/session/authorization';
import { permissions } from '../../../shared/api/permissions';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { TextField, TextareaField } from '../../../shared/components/ui/FormField';
import { Alert } from '../../../shared/components/ui/Alert';
import { validationMessage, valueLabel } from '../../../shared/i18n/messages';
import { roleSchema, roleDefaults, canCreateRole, canManageRole, canSaveRole, roleError, type Role, type RoleValues } from '../model/roles';
import { useRoleMutation } from '../api/useRoleMutation';

export function RoleFormDialog({ record, onClose, onSaved }: { record?: Role; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const formId = useId();
  const form = useForm<RoleValues>({ resolver: zodResolver(roleSchema), defaultValues: roleDefaults(record), mode: 'onChange' });
  const values = useWatch({ control: form.control });
  const allowed = record ? canManageRole(account.data, record, 'edit') : canCreateRole(account.data);
  const mutation = useRoleMutation(() => { onSaved(); onClose(); }, error => {
    if (error instanceof ApiError) for (const [field, message] of Object.entries(error.validationErrors)) if (field in roleSchema.shape) form.setError(field as keyof RoleValues, { message }, { shouldFocus: true });
    if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') form.setError('name', { message: 'roles.duplicate' }, { shouldFocus: true });
  });
  const feedback = (field: keyof RoleValues) => form.formState.errors[field]?.message ? validationMessage(form.formState.errors[field]!.message!) : undefined;
  const locked = !allowed || mutation.isPending;
  const validGrant = canSaveRole(account.data, values as RoleValues, record);
  const assignmentLimit = Number.isFinite(values.managementLevel) ? Math.min(values.managementLevel!, account.data?.maxAssignableRoleLevel ?? 0) : account.data?.maxAssignableRoleLevel;
  return <Dialog open title={t(record ? 'roles.editTitle' : 'roles.createTitle')} description={t('roles.formDescription', { level: account.data?.maxAssignableRoleLevel })} busy={mutation.isPending} onClose={onClose}
    footer={<><Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>{t('admin.cancel')}</Button>
      <Button type="submit" form={formId} loading={mutation.isPending} disabled={!validGrant || (Boolean(record) && !form.formState.isDirty)}>{t(record ? 'common.saveChanges' : 'roles.createAction')}</Button></>}>
    <form id={formId} className="resource-form" noValidate onSubmit={form.handleSubmit(parsed => {
      if (!canSaveRole(account.data, parsed, record) || mutation.isPending) return;
      mutation.mutate(record ? { kind: 'update', record, values: parsed } : { kind: 'create', values: parsed });
    })}>
      {!allowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
      {mutation.isError && <Alert tone="error">{roleError(mutation.error)}</Alert>}
      {record && <Alert>{t('roles.updateHint')}</Alert>}
      <TextField {...form.register('name')} label={t('admin.name')} required autoFocus maxLength={100} disabled={locked} error={feedback('name')} />
      <TextareaField {...form.register('description')} label={t('admin.description')} maxLength={255} disabled={locked} error={feedback('description')} />
      <TextField {...form.register('managementLevel', { valueAsNumber: true })} label={t('admin.managementLevel')} type="number" required min={0} max={account.data?.maxAssignableRoleLevel} step={1} disabled={locked} error={feedback('managementLevel')} hint={t('roles.managementHint')} />
      <TextField {...form.register('maxAssignableRoleLevel', { valueAsNumber: true })} label={t('admin.maximumAssignableLevel')} type="number" required min={0} max={assignmentLimit} step={1} disabled={locked} error={feedback('maxAssignableRoleLevel')} hint={t('roles.assignmentHint')} />
      <fieldset className="role-permissions" disabled={locked}><legend>{t('admin.permissions')}</legend>
        <p className="field-hint">{t('roles.permissionHint')}</p>
        <div className="role-permissions__grid">{permissions.map(permission => <label key={permission}>
          <input type="checkbox" value={permission} {...form.register('permissions')} disabled={locked || !hasPermission(account.data, permission)} />
          <span>{valueLabel(permission)}</span>
        </label>)}</div>
        {feedback('permissions') && <p className="field-error" role="alert">{feedback('permissions')}</p>}
      </fieldset>
      {!validGrant && allowed && <p className="resource-description">{t('roles.invalidGrant')}</p>}
    </form>
  </Dialog>;
}
