import { displayValue, errorMessage, fieldLabel } from '../../../shared/i18n/messages';
import { useTranslation } from 'react-i18next';
import { useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { RecordEditor } from './RecordEditor';
import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { retryApiQuery } from '../../../app/api/resourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { canReadResource } from '../../../app/session/resourceAccess';
import { canEditRecord, canSaveRecord, canRunRecordAction, type RecordActionKind } from '../model/access';
import { buildUpdate, type AdminRecord, type ResourceDefinition } from '../model/resources';

interface RecordAction { kind: RecordActionKind; label: string; path: string; method: 'PATCH' | 'POST'; description: string; danger?: boolean; }
interface RecordDialogProps {
  resource: ResourceDefinition;
  record: AdminRecord;
  sessionKey: string;
  currentUserId: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function RecordDialog({ resource, record, sessionKey, currentUserId, onClose, onSaved }: RecordDialogProps) {
  const { t } = useTranslation();
  const api = useApiClient();
  const account = useCurrentUser();
  const queryClient = useQueryClient();
  const formId = useId();
  const [editing, setEditing] = useState(false);
  const [confirmation, setConfirmation] = useState<RecordAction | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = ['admin-data', sessionKey, resource.key, 'record', record.id];
  const detail = useQuery({ queryKey: key,
    queryFn: ({ signal }) => api.get<AdminRecord>(`/api/${resource.key}/${record.id}`, { signal }), staleTime: 0,
    enabled: canReadResource(account.data, resource.key), retry: retryApiQuery });
  const row = detail.data ?? record;
  const actions: RecordAction[] = [];
  const path = `/api/${resource.key}/${row.id}`;
  if (resource.key === 'users' && row.id !== currentUserId) actions.push({
    kind: row.active ? 'deactivate' : 'activate',
    label: row.active ? t("admin.deactivateAccount") : t("admin.activateAccount"), path: `${path}/${row.active ? 'deactivate' : 'activate'}`, method: 'PATCH', danger: Boolean(row.active),
    description: row.active ? t("admin.thisEmployeeWillLoseApplicationAccessFutureAssignmentsMay") : t("admin.thisEmployeeWillRegainApplicationAccess"),
  });
  if (resource.key === 'shifts') {
    if (row.status === 'DRAFT') actions.push({ kind: 'publish', label: t("admin.publishShift"), path: `${path}/publish`, method: 'POST', description: t("admin.publishThisDraftSoEligibleEmployeesCanBeAssigned") });
    if (row.status !== 'CANCELLED') actions.push({ kind: 'cancelShift', label: t("admin.cancelShift"), path: `${path}/cancel`, method: 'POST', danger: true, description: t("admin.cancelThisShiftAndItsActiveAssignmentsThisCannot") });
  }
  if (resource.key === 'shift-assignments' && row.status === 'ASSIGNED') actions.push({ kind: 'cancelAssignment', label: t("admin.cancelAssignment"), path: `${path}/cancel`, method: 'PATCH', danger: true,
    description: t("admin.cancelThisAssignmentTheShiftSStaffingStatusWill") });
  if (resource.key === 'notifications' && !row.read) actions.push({ kind: 'read', label: t("admin.markAsRead"), path: `${path}/read`, method: 'POST', description: t("admin.markThisNotificationAsReadForItsRecipient") });

  type Operation = { values?: Record<string, unknown>; action?: RecordAction };
  const availableActions = actions.filter(action => canRunRecordAction(account.data, resource, row, action.kind));
  const editAllowed = canEditRecord(account.data, resource, row);
  const save = useResourceMutation<Operation, AdminRecord>(resource.key, {
    canMutate: (user, operation) => operation.action ? canRunRecordAction(user, resource, row, operation.action.kind)
      : canSaveRecord(user, resource, row, buildUpdate(resource, row, operation.values ?? {})),
    mutationFn: async (_api, operation) => {
      if (operation.action) return api.request<AdminRecord>(operation.action.path, { method: operation.action.method });
      const body = buildUpdate(resource, row, operation.values ?? {});
      if (Object.keys(body).length === 0) throw new Error("admin.noChanges");
      return resource.method === 'PUT' ? api.put<AdminRecord, typeof body>(path, body) : api.patch<AdminRecord, typeof body>(path, body);
    },
    onSuccess: updated => {
      queryClient.setQueryData(key, updated);
      onSaved(t("admin.recordUpdated", { resource: t(resource.label), id: record.id }));
      setEditing(false); setConfirmation(null); setErrors({});
    },
    onError: error => setErrors(error instanceof ApiError ? error.validationErrors : {}),
  });

  return <Dialog open onClose={() => { if (!save.isPending) onClose(); }} busy={save.isPending}
    title={confirmation?.label ?? (editing ? t("admin.editRecordTitle", { id: record.id }) : t("admin.recordTitle", { resource: t(resource.label), id: record.id }))}
    description={confirmation?.description ?? (editing ? t("admin.updateThisRecordChangesMayAffectRelatedSchedules") : t(resource.description))}
    footer={confirmation ? <>
      <Button variant="secondary" disabled={save.isPending} onClick={() => { setConfirmation(null); save.reset(); }}>{t("admin.back")}</Button>
      <Button variant={confirmation.danger ? 'danger' : 'primary'} loading={save.isPending} disabled={!canRunRecordAction(account.data, resource, row, confirmation.kind)}
        onClick={() => save.mutate({ action: confirmation })}>{confirmation.label}</Button>
    </> : editing ? <>
      <Button variant="secondary" disabled={save.isPending} onClick={() => { setEditing(false); save.reset(); setErrors({}); }}>{t("admin.cancel")}</Button>
      <Button type="submit" form={formId} loading={save.isPending} disabled={!editAllowed}>{t("common.saveChanges")}</Button>
    </> : <>
      <Button variant="secondary" onClick={onClose}>{t("admin.close")}</Button>
      {editAllowed && <Button disabled={!detail.isSuccess} onClick={() => { setEditing(true); save.reset(); }}>{t("admin.editRecord")}</Button>}
    </>}>
    {editing && !editAllowed && <Alert tone="error">{t('access.actionDenied')}</Alert>}
    {save.isError && <Alert tone="error">{errorMessage(save.error)}</Alert>}
    {detail.isError && <Alert tone="error">{t("admin.loadRecordError", { message: errorMessage(detail.error) })}</Alert>}
    {detail.isPending && <p role="status">{t("admin.loadingTheLatestRecord")}</p>}
    {!confirmation && (editing ? <RecordEditor resource={resource} record={row} formId={formId} pending={save.isPending || !editAllowed}
      errors={errors} sessionKey={sessionKey} onSubmit={values => save.mutate({ values })} /> : <>
      <dl className="record-details">{Object.entries(row).map(([name, value]) => <div key={name}>
        <dt>{fieldLabel(name)}</dt><dd>{displayValue(value, name)}</dd>
      </div>)}</dl>
      {resource.key === 'roles' && row.systemManaged === true && <p className="field-hint">{t("admin.builtInRolesCannotBeEditedOrDeleted")}</p>}
      {availableActions.length > 0 && <div className="record-actions">{availableActions.map(action => <Button key={action.label}
        variant={action.danger ? 'danger' : 'secondary'} disabled={!detail.isSuccess}
        onClick={() => { setConfirmation(action); save.reset(); }}>{action.label}</Button>)}</div>}
      <details className="record-json"><summary>{t("admin.viewResponseJson")}</summary><pre>{JSON.stringify(row, null, 2)}</pre></details>
    </>)}
  </Dialog>;
}
