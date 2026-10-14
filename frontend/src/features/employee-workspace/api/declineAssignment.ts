import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath } from '../../../shared/api/pagination.ts';
import type { Assignment } from '../../shift-planning/model/planning';

export function declineOwnAssignment(api: ApiClient, userId: number, record: Assignment): Promise<Assignment> {
  if (!Number.isSafeInteger(userId) || userId < 1 || record.assignedUserId !== userId) throw new Error('workspace.ownOnly');
  return api.patch<Assignment>(`${recordPath('shift-assignments', record.id!)}/decline`);
}
