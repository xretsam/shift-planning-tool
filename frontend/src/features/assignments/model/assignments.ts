import type { components } from '../../../shared/api/generated/schema';
import type { Employee } from '../../employees/model/employees';
import type { Contract } from '../../contracts/model/contracts';
import { canViewEmployee } from '../../employees/model/employees.ts';
import { canAssignShift, canAssignDepartment, fullStaffingScope, futureInstant, assignedCount, addDays, validDate, type Actor, type Shift, type Assignment } from '../../shift-planning/model/planning.ts';
import type { TranslationKey } from '../../../shared/i18n/i18n';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';

export type { Assignment };
export function staffingSummary(shift: Shift, rows: Assignment[]) {
  const active = assignedCount(rows);
  return { active, required: shift.requiredWorkers ?? 0, remaining: Math.max(0, (shift.requiredWorkers ?? 0) - active),
    cancelled: rows.filter(row => row.status === 'CANCELLED').length, declined: rows.filter(row => row.status === 'DECLINED').length };
}
export function assignmentBlockReason(actor: Actor | undefined, shift: Shift, rows?: Assignment[], now = Date.now()): TranslationKey | undefined {
  if (!canAssignDepartment(actor, shift.departmentId)) return 'access.actionDenied';
  if (!futureInstant(shift.startDateTime, now)) return 'assignments.started';
  if (shift.status === 'CANCELLED') return 'assignments.cancelledShift';
  if (shift.status === 'DRAFT') return 'assignments.publishFirst';
  if (!fullStaffingScope(actor, shift.departmentId)) return 'assignments.staffingUnavailable';
  if (rows === undefined) return 'assignments.staffingLoading';
  if (staffingSummary(shift, rows).remaining === 0 || shift.status === 'FILLED') return 'assignments.capacityFull';
  if (!canAssignShift(actor, shift, rows, now)) return 'planning.assignmentLocked';
  return undefined;
}
export function canCheckEligibility(actor: Actor | undefined, shift: Shift, employee?: Employee) {
  return Boolean(employee && Number.isSafeInteger(employee.id) && employee.id! > 0 && employee.departmentId === shift.departmentId && canViewEmployee(actor, employee)
    && fullStaffingScope(actor, shift.departmentId) && validDate(shift.date));
}
export function overlapRequest(shift: Shift, employeeId: number) {
  return { assignedUserId: employeeId, status: 'ASSIGNED' as const, dateFrom: addDays(shift.date!, -1), dateTo: addDays(shift.date!, 1), sort: ['id,asc'] };
}
function instant(value: string | undefined) {
  return value && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)) ? Date.parse(value) : undefined;
}
export function overlappingAssignments(shift: Shift, employeeId: number, rows: Assignment[]) {
  const start = instant(shift.startDateTime); const end = instant(shift.endDateTime);
  if (start === undefined || end === undefined || end <= start) return undefined;
  const overlaps: Assignment[] = [];
  for (const row of rows) {
    if (row.assignedUserId !== employeeId || row.status !== 'ASSIGNED' || row.shiftId === shift.id) continue;
    const rowStart = instant(row.shiftStartDateTime); const rowEnd = instant(row.shiftEndDateTime);
    if (rowStart === undefined || rowEnd === undefined || rowEnd <= rowStart) return undefined;
    if (rowStart < end && start < rowEnd) overlaps.push(row);
  }
  return overlaps;
}
export function employeeBlockReason(shift: Shift, employee: Employee, history: Assignment[], contract: Contract | null | undefined, overlaps: Assignment[] | undefined): TranslationKey | undefined {
  if (employee.active !== true) return 'errors.backend.USER_INACTIVE';
  if (employee.departmentId !== shift.departmentId) return 'errors.backend.USER_DEPARTMENT_MISMATCH';
  if (history.some(row => row.assignedUserId === employee.id)) return 'assignments.historyExists';
  if (contract === undefined || overlaps === undefined) return 'assignments.checksIncomplete';
  if (!contract || contract.userId !== employee.id || contract.status !== 'ACTIVE' || !validDate(contract.validFrom) || !validDate(contract.validTo)
    || !validDate(shift.date) || contract.validFrom > shift.date || contract.validTo < shift.date) return 'errors.backend.CONTRACT_NOT_ACTIVE';
  if (overlaps.length) return 'errors.backend.SHIFT_ASSIGNMENT_OVERLAP';
  return undefined;
}
const recoveryHints = {
  USER_INACTIVE: 'assignments.employeeChanged', USER_DEPARTMENT_MISMATCH: 'assignments.employeeChanged',
  CONTRACT_NOT_ACTIVE: 'assignments.contractChanged', SHIFT_ASSIGNMENT_ALREADY_EXISTS: 'assignments.historyExists',
  SHIFT_ASSIGNMENT_OVERLAP: 'assignments.overlapHint', SHIFT_CAPACITY_EXCEEDED: 'assignments.capacityChanged',
  SHIFT_NOT_OPEN: 'assignments.stateChanged', SHIFT_ALREADY_CANCELLED: 'assignments.stateChanged', SHIFT_ALREADY_STARTED: 'assignments.started',
  SHIFT_ASSIGNMENT_ALREADY_PROCESSED: 'assignments.processed',
} as const satisfies Partial<Record<string, TranslationKey>>;
export function assignmentErrorHint(error: unknown) {
  if (!(error instanceof ApiError) || !Object.hasOwn(recoveryHints, error.errorCode ?? '')) return undefined;
  const key = recoveryHints[error.errorCode as keyof typeof recoveryHints];
  return key ? translate(key) : undefined;
}
export function isAssignmentConflict(error: unknown) { return error instanceof ApiError && Object.hasOwn(recoveryHints, error.errorCode ?? ''); }
export function assignmentError(error: unknown) {
  const hint = assignmentErrorHint(error);
  return [errorMessage(error), hint].filter(Boolean).join(' ');
}
export type CreateAssignment = components['schemas']['CreateShiftAssignmentRequest'];
