import type { components } from '../../../shared/api/generated/schema';
import type { ResourceResponses, ResourceListRequest } from '../../../shared/api/resourceApi';
import type { Employee as Actor } from '../../employees/model/employees';
import { canViewEmployee } from '../../employees/model/employees.ts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { canViewDepartment } from '../../shift-planning/model/planning.ts';
import { listState } from '../../../shared/api/listState.ts';
import { paths } from '../../../app/router/paths.ts';

export type AuditEntry = components['schemas']['AuditLogResponse'];
export type AuditEntity = NonNullable<AuditEntry['entityType']>;
export function auditListRequest(params: URLSearchParams): ResourceListRequest<'audit-logs'> {
  return { ...listState(params), sort: ['createdAt,desc', 'id,desc'] };
}
export function canLoadAuditTarget(actor: Actor | undefined, entity: AuditEntity, id: number | undefined) {
  return hasPermission(actor, 'AUDIT_LOG_VIEW') && Number.isSafeInteger(id) && id! > 0
    && (entity === 'USER' || entity === 'CONTRACT' ? hasPermission(actor, 'USER_VIEW')
      : entity === 'SHIFT' || entity === 'SHIFT_ASSIGNMENT' ? hasPermission(actor, 'SHIFT_VIEW') : false);
}
type Target = ResourceResponses['users'] | ResourceResponses['contracts'] | ResourceResponses['shifts'] | ResourceResponses['shift-assignments'];
/** Targets are loaded on demand through their own authorized endpoints. An audit grant does not grant entity access. */
export function auditTargetPath(actor: Actor | undefined, entity: AuditEntity, id: number, target: Target): string | undefined {
  if (!canLoadAuditTarget(actor, entity, id) || target.id !== id) return undefined;
  if (entity === 'USER') return canViewEmployee(actor, target as ResourceResponses['users']) ? paths.userDetail(id) : undefined;
  // The contract endpoint has already checked its owner/department scope.
  if (entity === 'CONTRACT') return paths.contractDetail(id);
  if (entity === 'SHIFT') {
    const shift = target as ResourceResponses['shifts'];
    return canViewDepartment(actor, shift.departmentId) ? paths.shiftDetail(id) : undefined;
  }
  const assignment = target as ResourceResponses['shift-assignments'];
  if (assignment.assignedUserId === actor?.id) return paths.myAssignmentDetail(id);
  return Number.isSafeInteger(assignment.shiftId) && assignment.shiftId! > 0 && canViewDepartment(actor, assignment.departmentId)
    ? paths.shiftDetail(assignment.shiftId!) : undefined;
}
