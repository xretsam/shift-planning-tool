import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath } from '../../../shared/api/pagination.ts';
import { shiftSchema, shiftUpdate, type ShiftValues, type Shift, type Assignment } from '../model/planning.ts';

export type ShiftOperation = { kind: 'create'; values: ShiftValues } | { kind: 'update'; record: Shift; values: ShiftValues }
  | { kind: 'publish' | 'cancel' | 'delete'; record: Shift; assignments?: Assignment[] };
export function executeShiftOperation(api: ApiClient, operation: ShiftOperation): Promise<Shift | void> {
  if (operation.kind === 'create') return api.post<Shift, ShiftValues>('/api/shifts', shiftSchema.parse(operation.values));
  const path = recordPath('shifts', operation.record.id!);
  if (operation.kind === 'delete') return api.delete(path);
  if (operation.kind !== 'update') return api.post<Shift>(`${path}/${operation.kind}`);
  const values = shiftSchema.parse(operation.values);
  if (values.departmentId !== operation.record.departmentId) throw new Error('access.actionDenied');
  const body = shiftUpdate(operation.record, values);
  if (!Object.keys(body).length) throw new Error('admin.noChanges');
  return api.patch<Shift, typeof body>(path, body);
}
export type AssignmentOperation = { kind: 'assign'; shift: Shift; assignedUserId: number; assignments: Assignment[] }
  | { kind: 'cancel'; record: Assignment };
export function executeAssignmentOperation(api: ApiClient, operation: AssignmentOperation): Promise<Assignment> {
  if (operation.kind === 'cancel') return api.patch<Assignment>(`${recordPath('shift-assignments', operation.record.id!)}/cancel`);
  if (!Number.isSafeInteger(operation.assignedUserId) || operation.assignedUserId < 1) throw new Error('planning.chooseEmployee');
  return api.post<Assignment, { shiftId: number; assignedUserId: number }>('/api/shift-assignments', { shiftId: operation.shift.id!, assignedUserId: operation.assignedUserId });
}
