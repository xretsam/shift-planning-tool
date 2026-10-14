import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import type { Contract } from '../../contracts/model/contracts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { listState } from '../../../shared/api/listState.ts';
import { validDate, calendarDays, utcToday, futureInstant, assignmentStatuses, type Actor, type Assignment } from '../../shift-planning/model/planning.ts';

export function canViewMySchedule(actor: Actor | undefined) {
  return hasPermission(actor, 'SHIFT_VIEW') && Number.isSafeInteger(actor?.id) && actor!.id! > 0;
}
export function canViewMyContracts(actor: Actor | undefined) {
  return hasPermission(actor, 'USER_VIEW') && Number.isSafeInteger(actor?.id) && actor!.id! > 0;
}
export function canViewOwnAssignment(actor: Actor | undefined, assignment: Assignment) {
  return canViewMySchedule(actor) && Number.isSafeInteger(assignment.id) && assignment.id! > 0 && assignment.assignedUserId === actor?.id;
}
export function canDeclineOwnAssignment(actor: Actor | undefined, assignment: Assignment, now = Date.now()) {
  return canViewOwnAssignment(actor, assignment) && assignment.status === 'ASSIGNED' && futureInstant(assignment.shiftStartDateTime, now);
}
export function canViewOwnContract(actor: Actor | undefined, contract: Contract) {
  return canViewMyContracts(actor) && Number.isSafeInteger(contract.id) && contract.id! > 0 && contract.userId === actor?.id;
}
export function myScheduleRequest(params: URLSearchParams, userId: number): ResourceListRequest<'shift-assignments'> {
  return { ...listState(params), assignedUserId: userId,
    status: assignmentStatuses.find(status => status === params.get('status')),
    dateFrom: validDate(params.get('dateFrom')) ? params.get('dateFrom')! : undefined,
    dateTo: validDate(params.get('dateTo')) ? params.get('dateTo')! : undefined,
    sort: ['shift.date,asc', 'shift.startTime,asc', 'id,asc'] };
}
export function myCalendarRequest(params: URLSearchParams, userId: number, anchor: string) {
  const { page: _page, size: _size, ...request } = myScheduleRequest(params, userId);
  const days = calendarDays(anchor);
  return { ...request, dateFrom: request.dateFrom && request.dateFrom > days[0] ? request.dateFrom : days[0],
    dateTo: request.dateTo && request.dateTo < days.at(-1)! ? request.dateTo : days.at(-1)! };
}
export function invalidScheduleFilters(params: URLSearchParams) {
  return ['dateFrom', 'dateTo'].some(key => Boolean(params.get(key)) && !validDate(params.get(key)))
    || Boolean(params.get('dateFrom') && params.get('dateTo') && params.get('dateFrom')! > params.get('dateTo')!)
    || Boolean(params.get('status') && !assignmentStatuses.some(status => status === params.get('status')));
}
export function personalCalendarWindow(assignment: Assignment) {
  const values = [assignment.shiftStartDateTime, assignment.shiftEndDateTime];
  if (values.some(value => !value || !/(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value)))) return undefined;
  const start = new Date(values[0]!); const end = new Date(values[1]!);
  if (end <= start) return undefined;
  const time = (date: Date) => date.toISOString().slice(11, date.getUTCSeconds() ? 19 : 16);
  return { start: time(start), end: time(end), nextDay: utcToday(end.getTime()) !== utcToday(start.getTime()) };
}
