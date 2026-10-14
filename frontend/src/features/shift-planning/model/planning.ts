import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import { listState, routeId } from '../../../shared/api/listState.ts';
import { canCreateShiftType, canViewShiftTypeDepartment, globalShiftTypeView } from '../../shift-types/model/shiftTypes.ts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import '../../../shared/i18n/validation.ts';

export type Shift = components['schemas']['ShiftResponse'];
export type Assignment = components['schemas']['ShiftAssignmentResponse'];
export type Actor = components['schemas']['UserResponse'];
export const shiftStatuses = ['DRAFT', 'OPEN', 'FILLED', 'CANCELLED'] as const;
export const assignmentStatuses = ['ASSIGNED', 'DECLINED', 'CANCELLED'] as const;
export const canViewDepartment = canViewShiftTypeDepartment;
export const canCreateShift = canCreateShiftType;
export function validDate(value: string | undefined | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function utcToday(now = Date.now()) { return new Date(now).toISOString().slice(0, 10); }
export function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function moveMonth(value: string, amount: number) {
  const date = new Date(`${value.slice(0, 7)}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 10);
}
export function calendarDays(anchor: string) {
  const first = `${anchor.slice(0, 7)}-01`;
  const start = addDays(first, -(new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}
export function planningFilters(params: URLSearchParams) {
  const status = params.get('status');
  return { departmentId: routeId(params.get('departmentId') ?? undefined), shiftTypeId: routeId(params.get('shiftTypeId') ?? undefined),
    status: shiftStatuses.find(value => value === status), dateFrom: validDate(params.get('dateFrom')) ? params.get('dateFrom')! : undefined,
    dateTo: validDate(params.get('dateTo')) ? params.get('dateTo')! : undefined };
}
export function planningRequest(params: URLSearchParams) { return { ...listState(params), ...planningFilters(params), sort: ['date,asc', 'startTime,asc', 'id,asc'] }; }
export function calendarRequest(params: URLSearchParams, days: string[]) {
  const filters = planningFilters(params);
  return { ...filters, dateFrom: filters.dateFrom && filters.dateFrom > days[0] ? filters.dateFrom : days[0],
    dateTo: filters.dateTo && filters.dateTo < days.at(-1)! ? filters.dateTo : days.at(-1)!, sort: ['date,asc', 'startTime,asc', 'id,asc'] };
}
export function invalidFilters(params: URLSearchParams) {
  return ['departmentId', 'shiftTypeId', 'shiftId', 'assignedUserId'].some(key => params.has(key) && params.get(key) !== '' && !routeId(params.get(key)!))
    || ['dateFrom', 'dateTo'].some(key => params.has(key) && params.get(key) !== '' && !validDate(params.get(key)))
    || Boolean(params.get('dateFrom') && params.get('dateTo') && params.get('dateFrom')! > params.get('dateTo')!)
    || Boolean(params.get('status') && !(params.get('view') === 'assignments' ? assignmentStatuses : shiftStatuses).some(status => status === params.get('status')));
}
export function futureInstant(value: string | undefined, now = Date.now()) {
  return Boolean(value && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Date.parse(value) > now);
}
export function canEditShift(actor: Actor | undefined, shift: Shift, now = Date.now()) {
  return Number.isSafeInteger(shift.id) && shift.id! > 0 && Number.isSafeInteger(shift.departmentId) && shift.departmentId! > 0
    && canCreateShift(actor, shift.departmentId) && ['DRAFT', 'OPEN', 'FILLED'].includes(shift.status ?? '') && futureInstant(shift.startDateTime, now);
}
export function fullStaffingScope(actor: Actor | undefined, departmentId?: number) {
  return hasPermission(actor, 'SHIFT_VIEW') && (globalShiftTypeView(actor)
    || hasPermission(actor, 'SHIFT_ASSIGN') && typeof actor?.departmentId === 'number' && (departmentId === undefined || actor.departmentId === departmentId));
}
export function canAssignDepartment(actor: Actor | undefined, departmentId?: number) {
  return hasPermission(actor, 'SHIFT_VIEW') && hasPermission(actor, 'SHIFT_ASSIGN') && canViewDepartment(actor, departmentId)
    && (hasPermission(actor, 'SYSTEM_ADMIN') || hasPermission(actor, 'SHIFT_ASSIGN_ALL')
      || typeof actor?.departmentId === 'number' && (departmentId === undefined || actor.departmentId === departmentId));
}
export function assignedCount(assignments: Assignment[]) { return assignments.filter(row => row.status === 'ASSIGNED').length; }
export function shiftEditLimits(actor: Actor | undefined, shift: Shift, assignments?: Assignment[]) {
  const historyKnown = fullStaffingScope(actor, shift.departmentId) && assignments !== undefined;
  const canChangeDate = historyKnown && assignments.length === 0;
  return { canChangeDate, canChangeType: canChangeDate && shift.status === 'DRAFT',
    minimumWorkers: historyKnown ? Math.max(1, assignedCount(assignments)) : 1 };
}
export function shiftActionAllowed(actor: Actor | undefined, shift: Shift, action: 'publish' | 'cancel' | 'delete', assignments?: Assignment[], now = Date.now()) {
  if (!canEditShift(actor, shift, now)) return false;
  if (action === 'cancel') return true;
  if (shift.status !== 'DRAFT') return false;
  return action === 'publish' || fullStaffingScope(actor, shift.departmentId) && assignments !== undefined && assignments.length === 0;
}
export function canAssignShift(actor: Actor | undefined, shift: Shift, assignments?: Assignment[], now = Date.now()) {
  return Number.isSafeInteger(shift.id) && shift.id! > 0 && Number.isSafeInteger(shift.departmentId) && shift.departmentId! > 0
    && canAssignDepartment(actor, shift.departmentId) && fullStaffingScope(actor, shift.departmentId) && shift.status === 'OPEN'
    && futureInstant(shift.startDateTime, now) && assignments !== undefined && assignedCount(assignments) < (shift.requiredWorkers ?? 0);
}
export function canCancelAssignment(actor: Actor | undefined, row: Assignment, now = Date.now()) {
  return Number.isSafeInteger(row.id) && row.id! > 0 && Number.isSafeInteger(row.departmentId) && row.departmentId! > 0
    && canAssignDepartment(actor, row.departmentId) && row.status === 'ASSIGNED' && futureInstant(row.shiftStartDateTime, now);
}
export const shiftSchema = z.object({
  departmentId: z.number().int().positive('admin.chooseADepartment'), shiftTypeId: z.number().int().positive('planning.chooseType'),
  date: z.string().refine(validDate, 'planning.validDate'), requiredWorkers: z.number().int().min(1).max(2147483647), note: z.string().trim().max(500),
});
export type ShiftValues = z.infer<typeof shiftSchema>;
export function shiftDefaults(record?: Shift, departmentId?: number, date?: string): ShiftValues {
  return { departmentId: record?.departmentId ?? departmentId ?? NaN, shiftTypeId: record?.shiftTypeId ?? NaN,
    date: record?.date ?? date ?? utcToday(), requiredWorkers: record?.requiredWorkers ?? 1, note: record?.note ?? '' };
}
export function shiftUpdate(record: Shift, values: ShiftValues): components['schemas']['UpdateShiftRequest'] {
  const { departmentId: _departmentId, ...editable } = values;
  return Object.fromEntries(Object.entries(editable).filter(([key, value]) => value !== (record[key as keyof Shift] ?? '')));
}
export function planningError(error: unknown) {
  if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') return translate('planning.duplicate');
  if (error instanceof ApiError && ['VALIDATION_ERROR', 'SHIFT_MODIFICATION_NOT_ALLOWED'].includes(error.errorCode ?? '')) return error.message;
  return errorMessage(error);
}
