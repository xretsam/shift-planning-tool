import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import type { components } from '../../../shared/api/generated/schema';
import { recordPath } from '../../../shared/api/pagination.ts';
import { shiftTypeSchema, shiftTypeUpdate, type ShiftType, type ShiftTypeValues } from '../model/shiftTypes.ts';

export type ShiftTypeOperation = { kind: 'create'; values: ShiftTypeValues }
  | { kind: 'update'; record: ShiftType; values: ShiftTypeValues }
  | { kind: 'activate'; record: ShiftType } | { kind: 'deactivate'; record: ShiftType } | { kind: 'delete'; record: ShiftType };
export function executeShiftTypeOperation(api: ApiClient, operation: ShiftTypeOperation): Promise<ShiftType | void> {
  if (operation.kind === 'create') {
    const body: components['schemas']['CreateShiftTypeRequest'] = shiftTypeSchema.parse(operation.values);
    return api.post<ShiftType, typeof body>('/api/shift-types', body);
  }
  const path = recordPath('shift-types', operation.record.id!);
  if (operation.kind === 'delete') return api.delete(path);
  if (operation.kind === 'activate' || operation.kind === 'deactivate') return api.patch<ShiftType>(`${path}/${operation.kind}`);
  const values = shiftTypeSchema.parse(operation.values);
  if (values.departmentId !== operation.record.departmentId) throw new Error('access.actionDenied');
  const body = shiftTypeUpdate(operation.record, values);
  if (!Object.keys(body).length) throw new Error('admin.noChanges');
  return api.patch<ShiftType, typeof body>(path, body);
}
