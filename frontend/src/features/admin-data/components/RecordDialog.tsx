import { useId, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../shared/api/ApiClientProvider';
import { ApiError } from '../../../shared/api/ApiClient';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { RecordEditor } from './RecordEditor';
import { buildUpdate, canEdit, type AdminRecord, type ResourceDefinition } from '../model/resources';

interface RecordAction { label: string; path: string; method: 'PATCH' | 'POST'; description: string; danger?: boolean; }
interface RecordDialogProps {
  resource: ResourceDefinition;
  record: AdminRecord;
  sessionKey: string;
  currentUserId: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function RecordDialog({ resource, record, sessionKey, currentUserId, onClose, onSaved }: RecordDialogProps) {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const formId = useId();
  const [editing, setEditing] = useState(false);
  const [confirmation, setConfirmation] = useState<RecordAction | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = ['admin-data', sessionKey, resource.key, 'record', record.id];
  const detail = useQuery({ queryKey: key,
    queryFn: ({ signal }) => api.get<AdminRecord>(`/api/${resource.key}/${record.id}`, { signal }), staleTime: 0 });
  const row = detail.data ?? record;
  const actions: RecordAction[] = [];
  const path = `/api/${resource.key}/${row.id}`;
  if (resource.key === 'users' && row.id !== currentUserId) actions.push({
    label: row.active ? 'Deactivate account' : 'Activate account', path: `${path}/${row.active ? 'deactivate' : 'activate'}`, method: 'PATCH', danger: Boolean(row.active),
    description: row.active ? 'This employee will lose application access. Future assignments may be cancelled.' : 'This employee will regain application access.',
  });
  if (resource.key === 'shifts') {
    if (row.status === 'DRAFT') actions.push({ label: 'Publish shift', path: `${path}/publish`, method: 'POST', description: 'Publish this draft so eligible employees can be assigned.' });
    if (row.status !== 'CANCELLED') actions.push({ label: 'Cancel shift', path: `${path}/cancel`, method: 'POST', danger: true, description: 'Cancel this shift and its active assignments. This cannot be undone here.' });
  }
  if (resource.key === 'shift-assignments' && row.status === 'ASSIGNED') actions.push({ label: 'Cancel assignment', path: `${path}/cancel`, method: 'PATCH', danger: true,
    description: 'Cancel this assignment. The shift’s staffing status will be recalculated.' });
  if (resource.key === 'notifications' && !row.read) actions.push({ label: 'Mark as read', path: `${path}/read`, method: 'POST', description: 'Mark this notification as read for its recipient.' });

  const save = useMutation({
    mutationFn: async (operation: { values?: Record<string, unknown>; action?: RecordAction }) => {
      if (operation.action) return api.request<AdminRecord>(operation.action.path, { method: operation.action.method });
      const body = buildUpdate(resource, row, operation.values ?? {});
      if (Object.keys(body).length === 0) throw new Error('No changes to save.');
      return resource.method === 'PUT' ? api.put<AdminRecord, typeof body>(path, body) : api.patch<AdminRecord, typeof body>(path, body);
    },
    onSuccess: updated => {
      queryClient.setQueryData(key, updated);
      void queryClient.invalidateQueries({ queryKey: ['admin-data'] });
      void queryClient.invalidateQueries({ queryKey: ['current-user'] });
      onSaved(`${resource.label} record #${record.id} updated.`);
      setEditing(false); setConfirmation(null); setErrors({});
    },
    onError: error => setErrors(error instanceof ApiError ? error.validationErrors : {}),
  });

  return <Dialog open onClose={() => { if (!save.isPending) onClose(); }} busy={save.isPending}
    title={confirmation?.label ?? `${editing ? 'Edit' : resource.label} record #${record.id}`}
    description={confirmation?.description ?? (editing ? 'Update this record. Changes may affect related schedules.' : resource.description)}
    footer={confirmation ? <>
      <Button variant="secondary" disabled={save.isPending} onClick={() => { setConfirmation(null); save.reset(); }}>Back</Button>
      <Button variant={confirmation.danger ? 'danger' : 'primary'} loading={save.isPending}
        onClick={() => save.mutate({ action: confirmation })}>{confirmation.label}</Button>
    </> : editing ? <>
      <Button variant="secondary" disabled={save.isPending} onClick={() => { setEditing(false); save.reset(); setErrors({}); }}>Cancel</Button>
      <Button type="submit" form={formId} loading={save.isPending}>Save changes</Button>
    </> : <>
      <Button variant="secondary" onClick={onClose}>Close</Button>
      {canEdit(resource, row) && <Button disabled={!detail.isSuccess} onClick={() => { setEditing(true); save.reset(); }}>Edit record</Button>}
    </>}>
    {save.isError && <Alert tone="error">{save.error.message}</Alert>}
    {detail.isError && <Alert tone="error">Unable to load this record: {detail.error.message}</Alert>}
    {detail.isPending && <p role="status">Loading the latest record…</p>}
    {!confirmation && (editing ? <RecordEditor resource={resource} record={row} formId={formId} pending={save.isPending}
      errors={errors} sessionKey={sessionKey} onSubmit={values => save.mutate({ values })} /> : <>
      <dl className="record-details">{Object.entries(row).map(([name, value]) => <div key={name}>
        <dt>{name.replace(/([A-Z])/g, ' $1')}</dt><dd>{value == null ? '—' : Array.isArray(value) ? value.join(', ') || '—' : String(value)}</dd>
      </div>)}</dl>
      {resource.key === 'roles' && row.systemManaged === true && <p className="field-hint">Built-in roles cannot be edited or deleted.</p>}
      {actions.length > 0 && <div className="record-actions">{actions.map(action => <Button key={action.label}
        variant={action.danger ? 'danger' : 'secondary'} disabled={!detail.isSuccess}
        onClick={() => { setConfirmation(action); save.reset(); }}>{action.label}</Button>)}</div>}
      <details className="record-json"><summary>View response JSON</summary><pre>{JSON.stringify(row, null, 2)}</pre></details>
    </>)}
  </Dialog>;
}
