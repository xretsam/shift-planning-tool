import type { Actor, Assignment, Shift } from '../../shift-planning/model/planning';
import { utcToday, addDays, fullStaffingScope, canViewDepartment } from '../../shift-planning/model/planning.ts';
import { canViewMySchedule, canViewOwnAssignment } from '../../employee-workspace/model/workspace.ts';
import { canManagePlanning, canAccessFeature, type Feature } from '../../../app/router/featureAccess.ts';
import { globalShiftTypeView } from '../../shift-types/model/shiftTypes.ts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { paths } from '../../../app/router/paths.ts';
import type { TranslationKey } from '../../../shared/i18n/i18n';
import type { IconName } from '../../../shared/components/ui/Icon';

export const overviewRefreshInterval = 60_000;
export function overviewWindow(now = Date.now()) {
  const today = utcToday(now);
  const dateTo = addDays(today, 6);
  return { today, dateFrom: addDays(today, -1), dateTo, end: Date.parse(`${addDays(dateTo, 1)}T00:00:00Z`) };
}
export type OverviewWindow = ReturnType<typeof overviewWindow>;
function validDepartment(actor: Actor | undefined) { return Number.isSafeInteger(actor?.departmentId) && actor!.departmentId! > 0; }
export function canLoadPersonalOverview(actor: Actor | undefined) {
  return canViewMySchedule(actor) && (!hasPermission(actor, 'SHIFT_ASSIGN') || globalShiftTypeView(actor) || validDepartment(actor));
}
export function canLoadManagementOverview(actor: Actor | undefined) {
  return canManagePlanning(actor) && (globalShiftTypeView(actor) || validDepartment(actor));
}
export function managementDepartment(actor: Actor) { return globalShiftTypeView(actor) ? undefined : actor.departmentId; }
export function canLoadOverviewStaffing(actor: Actor | undefined) {
  return canLoadManagementOverview(actor) && fullStaffingScope(actor, actor ? managementDepartment(actor) : undefined);
}
function instant(value: string | undefined) { return value && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN; }
function inWindow(start: string | undefined, end: string | undefined, window: OverviewWindow, now: number) {
  const begins = instant(start), ends = instant(end);
  return Number.isFinite(begins) && Number.isFinite(ends) && ends > begins && ends > now && begins < window.end;
}
function unique<T extends { id?: number }>(records: T[]) {
  return [...new Map(records.filter(record => Number.isSafeInteger(record.id) && record.id! > 0).map(record => [record.id, record])).values()];
}
export function personalUpcoming(actor: Actor | undefined, records: Assignment[], window: OverviewWindow, now = Date.now()) {
  return unique(records).filter(record => canViewOwnAssignment(actor, record) && record.status === 'ASSIGNED'
    && inWindow(record.shiftStartDateTime, record.shiftEndDateTime, window, now))
    .sort((a, b) => instant(a.shiftStartDateTime) - instant(b.shiftStartDateTime) || a.id! - b.id!);
}
export function managementUpcoming(actor: Actor | undefined, records: Shift[], window: OverviewWindow, now = Date.now()) {
  return unique(records).filter(record => Number.isSafeInteger(record.departmentId) && record.departmentId! > 0 && canViewDepartment(actor, record.departmentId)
    && ['DRAFT', 'OPEN', 'FILLED'].includes(record.status ?? '') && inWindow(record.startDateTime, record.endDateTime, window, now)
    && (record.status !== 'DRAFT' || instant(record.startDateTime) > now))
    .sort((a, b) => instant(a.startDateTime) - instant(b.startDateTime) || a.id! - b.id!);
}
/** A personal assignment list cannot establish a department's staffing totals. */
export function managementSummary(actor: Actor | undefined, shifts: Shift[], assignments: Assignment[] | undefined, now = Date.now()) {
  const published = shifts.filter(shift => ['OPEN', 'FILLED'].includes(shift.status ?? '') && instant(shift.startDateTime) > now);
  const complete = assignments !== undefined && published.every(shift => fullStaffingScope(actor, shift.departmentId)
    && Number.isInteger(shift.requiredWorkers) && shift.requiredWorkers! > 0);
  const counts = new Map<string, number>();
  if (complete) for (const row of unique(assignments!)) {
    if (row.status !== 'ASSIGNED') continue;
    const key = `${row.shiftId}:${row.departmentId}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const capacity = complete ? published.map(shift => {
    const assigned = counts.get(`${shift.id}:${shift.departmentId}`) ?? 0;
    return { shiftId: shift.id!, remaining: Math.max(0, shift.requiredWorkers! - assigned) };
  }) : undefined;
  return { upcoming: shifts.length, drafts: shifts.filter(shift => shift.status === 'DRAFT' && instant(shift.startDateTime) > now).length,
    open: published.filter(shift => shift.status === 'OPEN').length,
    remaining: capacity?.reduce((total, shift) => total + shift.remaining, 0), capacity };
}
export function overviewPlanningPath(window: OverviewWindow, status?: Shift['status']) {
  const params = new URLSearchParams({ view: 'list', dateFrom: window.dateFrom, dateTo: window.dateTo });
  if (status) params.set('status', status);
  return `${paths.shifts}?${params}`;
}
export interface OverviewLink { label: TranslationKey; path: string; feature: Feature; }
export interface OverviewGroup { title: TranslationKey; description: TranslationKey; icon: IconName; links: OverviewLink[]; }
const groups: OverviewGroup[] = [
  { title: 'overview.personalTools', description: 'overview.personalToolsDescription', icon: 'user', links: [
    { label: 'navigation.mySchedule', path: paths.schedule, feature: 'schedule' },
    { label: 'workspace.myContracts', path: paths.myContracts, feature: 'myContracts' },
    { label: 'navigation.notifications', path: paths.notifications, feature: 'notifications' },
    { label: 'account.title', path: paths.profile, feature: 'profile' },
  ] },
  { title: 'overview.yourOrganization', description: 'overview.bringDepartmentsEmployeesAndContractsIntoOnePlace', icon: 'building', links: [
    { label: 'navigation.departments', path: paths.departments, feature: 'departments' },
    { label: 'navigation.employees', path: paths.users, feature: 'users' },
    { label: 'navigation.contracts', path: paths.contracts, feature: 'contracts' },
  ] },
  { title: 'navigation.shiftPlanning', description: 'overview.buildYourTeamSScheduleAndSeeWhereCoverage', icon: 'calendar', links: [
    { label: 'navigation.shiftPlanning', path: paths.shifts, feature: 'shifts' },
    { label: 'navigation.shiftTypes', path: paths.shiftTypes, feature: 'shiftTypes' },
  ] },
  { title: 'navigation.administration', description: 'overview.administrationDescription', icon: 'shield', links: [
    { label: 'navigation.rolesPermissions', path: paths.roles, feature: 'roles' },
    { label: 'navigation.auditHistory', path: paths.audit, feature: 'audit' },
    { label: 'navigation.adminData', path: paths.adminData, feature: 'adminData' },
  ] },
];
export function overviewGroups(actor: Actor | undefined): OverviewGroup[] {
  return groups.map(group => ({ ...group, links: group.links.filter(link => canAccessFeature(actor, link.feature)) })).filter(group => group.links.length > 0);
}
const steps = [
  { title: 'overview.setUpYourOrganization', description: 'overview.defineDepartmentsAndAddThePeopleWhoMakeUp', path: paths.departments, feature: 'departments', permission: 'DEPARTMENT_EDIT' },
  { title: 'overview.establishWorkingArrangements', description: 'overview.addContractsAndDefineTheShiftTypesYourTeam', path: paths.contracts, feature: 'contracts', permission: 'USER_EDIT' },
  { title: 'overview.planAndAssignShifts', description: 'overview.createShiftsPublishThePlanAndAssignEligibleEmployees', path: paths.shifts, feature: 'shifts', permission: 'SHIFT_EDIT' },
  { title: 'overview.assignStaff', description: 'overview.assignStaffDescription', path: paths.shifts, feature: 'shifts', permission: 'SHIFT_ASSIGN' },
] as const;
export function overviewSteps(actor: Actor | undefined) { return steps.filter(step => hasPermission(actor, step.permission) && canAccessFeature(actor, step.feature)); }
