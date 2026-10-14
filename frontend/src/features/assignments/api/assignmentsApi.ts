import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath } from '../../../shared/api/pagination.ts';
import type { Shift, Assignment } from '../../shift-planning/model/planning';
import type { CreateAssignment } from '../model/assignments';

export type AssignmentOperation = { kind: 'assign'; shift: Shift; assignedUserId: number; assignments: Assignment[] } | { kind: 'cancel'; record: Assignment };
export function executeAssignmentOperation(api: ApiClient, operation: AssignmentOperation): Promise<Assignment> {
  if (operation.kind === 'cancel') return api.patch<Assignment>(`${recordPath('shift-assignments', operation.record.id!)}/cancel`);
  recordPath('shifts', operation.shift.id!);
  if (!Number.isSafeInteger(operation.assignedUserId) || operation.assignedUserId < 1) throw new Error('planning.chooseEmployee');
  return api.post<Assignment, CreateAssignment>('/api/shift-assignments', { shiftId: operation.shift.id!, assignedUserId: operation.assignedUserId });
}
