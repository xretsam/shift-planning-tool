import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { resourcePage } from '../src/shared/api/resourceApi.ts';
import { allPages } from '../src/shared/api/pagination.ts';
import { QueryClient } from '@tanstack/react-query';
import { invalidateResourceChange, resourceKeys } from '../src/app/api/resourceQueries.ts';
import { errorMessage } from '../src/shared/i18n/messages.ts';
import { executeShiftOperation } from '../src/features/shift-planning/api/planningApi.ts';
import { executeAssignmentOperation } from '../src/features/assignments/api/assignmentsApi.ts';
import { calendarDays, calendarRequest, moveMonth, addDays, validDate, planningRequest, invalidFilters, canCreateShift, canEditShift, canAssignShift, canAssignDepartment, fullStaffingScope, shiftActionAllowed, shiftEditLimits, canCancelAssignment, assignedCount, shiftSchema, shiftDefaults, shiftUpdate, futureInstant, planningError, type Actor, type Shift, type Assignment } from '../src/features/shift-planning/model/planning.ts';

const now = Date.parse('2026-10-13T10:00:00Z');
const shift: Shift = { id: 5, departmentId: 2, shiftTypeId: 3, date: '2026-10-14', startTime: '22:00:00', durationMinutes: 480,
  startDateTime: '2026-10-14T22:00:00Z', endDateTime: '2026-10-15T06:00:00Z', requiredWorkers: 2, status: 'DRAFT', timeZone: 'UTC' };
const assignment: Assignment = { id: 6, shiftId: 5, departmentId: 2, assignedUserId: 8, status: 'ASSIGNED', shiftStartDateTime: shift.startDateTime, timeZone: 'UTC' };
const manager: Actor = { id: 7, active: true, departmentId: 2, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_ASSIGN'], maxAssignableRoleLevel: 0 };

test('calendar arithmetic stays in UTC across leap years and month boundaries', () => {
  const days = calendarDays('2026-10-13');
  assert.equal(days.length, 42); assert.equal(days[0], '2026-09-28'); assert.equal(days.at(-1), '2026-11-08');
  assert.equal(calendarDays('2026-06-30')[0], '2026-06-01');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29'); assert.equal(addDays('2025-12-31', 1), '2026-01-01');
  assert.equal(moveMonth('2026-01-31', -1), '2025-12-01'); assert.equal(moveMonth('2026-01-31', 1), '2026-02-01');
  for (const date of ['2026-02-29', '2026-13-01', '2026-10-1', 'invalid']) assert.equal(validDate(date), false);
  assert.equal(validDate('2024-02-29'), true);
  const range = calendarRequest(new URLSearchParams('dateFrom=2026-10-10&dateTo=2026-10-20&departmentId=2'), days);
  assert.equal(range.dateFrom, '2026-10-10'); assert.equal(range.dateTo, '2026-10-20'); assert.equal(range.departmentId, 2);
});

test('URL filters preserve valid paging and reject invalid or silently ignored filters', () => {
  const request = planningRequest(new URLSearchParams('page=2&size=10&departmentId=2&shiftTypeId=3&status=FILLED&dateFrom=2026-10-13'));
  assert.equal(request.page, 2); assert.equal(request.size, 10); assert.equal(request.status, 'FILLED'); assert.equal(request.shiftTypeId, 3);
  for (const params of ['departmentId=-2', 'shiftTypeId=no', 'assignedUserId=0', 'dateFrom=2026-02-30', 'dateFrom=2026-10-20&dateTo=2026-10-10', 'status=ASSIGNED']) assert.equal(invalidFilters(new URLSearchParams(params)), true, params);
  assert.equal(invalidFilters(new URLSearchParams('view=assignments&status=DECLINED&assignedUserId=8')), false);
});

test('editing, assigning and complete staffing require independent department scopes and base grants', () => {
  assert.equal(canEditShift(manager, shift, now), true); assert.equal(canEditShift(manager, { ...shift, departmentId: 3 }, now), false);
  assert.equal(canCreateShift({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_EDIT_ALL'] }, 3), false);
  assert.equal(canCreateShift({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_EDIT_ALL', 'SHIFT_VIEW_ALL'] }, 3), true);
  assert.equal(canEditShift({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_VIEW_ALL'] }, shift, now), false);
  assert.equal(canAssignDepartment({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_ASSIGN_ALL'] }, 2), false);
  assert.equal(fullStaffingScope({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT'] }, 2), false);
  assert.equal(fullStaffingScope(manager, 3), false); assert.equal(fullStaffingScope({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_VIEW_ALL'] }, 3), true);
  assert.equal(canEditShift({ ...manager, active: false }, shift, now), false);
  assert.equal(canCreateShift({ ...manager, departmentId: undefined, roles: ['SYSTEM_ADMIN'], permissions: ['SHIFT_VIEW', 'SHIFT_EDIT'] }), false);
  assert.equal(canCreateShift({ ...manager, permissions: ['SYSTEM_ADMIN'] }), false);
});

test('lifecycle guards treat all assignment history as meaningful and fail closed for unknown staffing', () => {
  assert.equal(shiftActionAllowed(manager, shift, 'publish', undefined, now), true);
  assert.equal(shiftActionAllowed(manager, shift, 'delete', undefined, now), false);
  assert.equal(shiftActionAllowed(manager, shift, 'delete', [], now), true);
  assert.equal(shiftActionAllowed(manager, shift, 'delete', [{ ...assignment, status: 'CANCELLED' }], now), false);
  assert.equal(shiftActionAllowed(manager, { ...shift, status: 'OPEN' }, 'delete', [], now), false);
  assert.equal(shiftActionAllowed(manager, { ...shift, status: 'FILLED' }, 'cancel', [assignment], now), true);
  for (const status of ['DRAFT', 'OPEN', 'FILLED', 'CANCELLED'] as const) {
    const started = { ...shift, status, startDateTime: '2026-10-13T10:00:00Z' };
    assert.equal(canEditShift(manager, started, now), false);
    for (const action of ['publish', 'cancel', 'delete'] as const) assert.equal(shiftActionAllowed(manager, started, action, [], now), false);
  }
  assert.equal(canEditShift(manager, { ...shift, status: 'CANCELLED' }, now), false);
  assert.equal(canEditShift(manager, { ...shift, status: undefined }, now), false);
  assert.equal(canEditShift(manager, { ...shift, id: -1 }, now), false);
  assert.equal(futureInstant('2026-10-14T22:00:00', now), false);
  assert.deepEqual(shiftEditLimits(manager, shift, []), { canChangeDate: true, canChangeType: true, minimumWorkers: 1 });
  assert.deepEqual(shiftEditLimits(manager, { ...shift, status: 'OPEN' }, []), { canChangeDate: true, canChangeType: false, minimumWorkers: 1 });
  assert.deepEqual(shiftEditLimits(manager, shift, [{ ...assignment, status: 'DECLINED' }]), { canChangeDate: false, canChangeType: false, minimumWorkers: 1 });
  assert.deepEqual(shiftEditLimits(manager, shift, [assignment, { ...assignment, id: 8 }]), { canChangeDate: false, canChangeType: false, minimumWorkers: 2 });
  assert.deepEqual(shiftEditLimits({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT'] }, shift, []), { canChangeDate: false, canChangeType: false, minimumWorkers: 1 });
});

test('staffing counts exclude history and require a future open shift with space', () => {
  const history = [assignment, { ...assignment, id: 7, status: 'DECLINED' as const }];
  assert.equal(assignedCount(history), 1);
  assert.equal(canAssignShift(manager, { ...shift, status: 'OPEN' }, history, now), true);
  assert.equal(canAssignShift(manager, { ...shift, status: 'OPEN', requiredWorkers: 1 }, history, now), false);
  assert.equal(canAssignShift(manager, { ...shift, status: 'OPEN' }, undefined, now), false);
  assert.equal(canAssignShift(manager, shift, [], now), false);
  assert.equal(canCancelAssignment(manager, assignment, now), true);
  assert.equal(canCancelAssignment(manager, { ...assignment, status: 'CANCELLED' }, now), false);
  assert.equal(canCancelAssignment(manager, { ...assignment, departmentId: 3 }, now), false);
  assert.equal(canCancelAssignment(manager, { ...assignment, shiftStartDateTime: '2026-10-13T09:59:59Z' }, now), false);
});

test('validated minimal shift updates preserve saved type snapshots and clear notes', () => {
  const defaults = shiftDefaults(shift);
  assert.deepEqual(shiftUpdate(shift, defaults), {});
  assert.deepEqual(shiftUpdate(shift, { ...defaults, requiredWorkers: 3, departmentId: 99 }), { requiredWorkers: 3 });
  assert.deepEqual(shiftUpdate({ ...shift, note: 'Old note' }, defaults), { note: '' });
  assert.equal(shiftSchema.parse({ ...defaults, note: '  Planning  ' }).note, 'Planning');
  for (const invalid of [{ requiredWorkers: 0 }, { requiredWorkers: 1.5 }, { requiredWorkers: 2147483648 }, { departmentId: NaN }, { shiftTypeId: 0 }, { date: '2026-02-30' }, { note: 'x'.repeat(501) }]) assert.equal(shiftSchema.safeParse({ ...defaults, ...invalid }).success, false);
});

test('writes use draft/create, minimal PATCH, bodyless POST lifecycle and PATCH assignment cancellation', async () => {
  const original = globalThis.fetch;
  const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return init?.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response(JSON.stringify(shift)); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await executeShiftOperation(api, { kind: 'create', values: shiftDefaults(shift) });
    await executeShiftOperation(api, { kind: 'update', record: shift, values: { ...shiftDefaults(shift), note: 'New note' } });
    await executeShiftOperation(api, { kind: 'publish', record: shift });
    await executeShiftOperation(api, { kind: 'cancel', record: shift });
    await executeShiftOperation(api, { kind: 'delete', record: shift });
    await executeAssignmentOperation(api, { kind: 'assign', shift, assignedUserId: 8, assignments: [] });
    await executeAssignmentOperation(api, { kind: 'cancel', record: assignment });
    assert.deepEqual(calls[1], { path: '/api/shifts/5', method: 'PATCH', body: { note: 'New note' } });
    assert.deepEqual(calls.slice(2), [
      { path: '/api/shifts/5/publish', method: 'POST', body: undefined }, { path: '/api/shifts/5/cancel', method: 'POST', body: undefined },
      { path: '/api/shifts/5', method: 'DELETE', body: undefined }, { path: '/api/shift-assignments', method: 'POST', body: { shiftId: 5, assignedUserId: 8 } },
      { path: '/api/shift-assignments/6/cancel', method: 'PATCH', body: undefined },
    ]);
    assert.throws(() => executeShiftOperation(api, { kind: 'update', record: shift, values: { ...shiftDefaults(shift), departmentId: 99 } }), /access.actionDenied/);
    assert.throws(() => executeShiftOperation(api, { kind: 'update', record: shift, values: shiftDefaults(shift) }), /admin.noChanges/);
  } finally { globalThis.fetch = original; }
});

test('calendar and staffing pagination fetch complete ranges and use flat assignment filters', async () => {
  const original = globalThis.fetch;
  const urls: URL[] = [];
  try {
    globalThis.fetch = async input => {
      const url = new URL(String(input), 'http://localhost'); urls.push(url);
      const page = Number(url.searchParams.get('page'));
      return new Response(JSON.stringify({ content: page === 0 ? Array.from({ length: 100 }, (_, index) => ({ ...shift, id: index + 1 })) : [{ ...shift, id: 101 }], page, size: 100, totalPages: 2, totalElements: 101 }));
    };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const range = calendarRequest(new URLSearchParams(), calendarDays('2026-10-13'));
    const rows = await allPages((page, size, signal) => resourcePage(api, 'shifts', { ...range, page, size }, signal));
    assert.equal(rows.length, 101); assert.equal(urls.length, 2);
    for (const url of urls) { assert.equal(url.searchParams.get('dateFrom'), '2026-09-28'); assert.equal(url.searchParams.get('dateTo'), '2026-11-08'); }
    await resourcePage(api, 'shift-assignments', { shiftId: 5, assignedUserId: 8, status: 'ASSIGNED' });
    assert.equal(urls.at(-1)!.searchParams.get('shiftId'), '5'); assert.equal(urls.at(-1)!.searchParams.get('assignedUserId'), '8'); assert.equal(urls.at(-1)!.searchParams.has('filter'), false);
  } finally { globalThis.fetch = original; }
});

test('eligibility errors are readable and scheduling caches invalidate together', async () => {
  for (const code of ['USER_INACTIVE', 'USER_DEPARTMENT_MISMATCH', 'CONTRACT_NOT_ACTIVE', 'SHIFT_ASSIGNMENT_ALREADY_EXISTS', 'SHIFT_ASSIGNMENT_OVERLAP', 'SHIFT_CAPACITY_EXCEEDED', 'SHIFT_NOT_OPEN', 'SHIFT_ALREADY_STARTED']) {
    const message = errorMessage(new ApiError('Backend', 400, code)); assert.notEqual(message, 'Backend'); assert.doesNotMatch(message, /errors\.backend|API request failed/);
  }
  assert.match(planningError(new ApiError('Duplicate', 409, 'DUPLICATE_ENTITY')), /already exists/);
  assert.equal(planningError(new ApiError('Date locked by assignment history', 400, 'SHIFT_MODIFICATION_NOT_ALLOWED')), 'Date locked by assignment history');
  const client = new QueryClient(); const scope = { mode: 'stub', subject: 'test', user: manager };
  for (const resource of ['shifts', 'shift-assignments', 'notifications', 'contracts'] as const) client.setQueryData(resourceKeys.list(scope, resource, {}), []);
  await invalidateResourceChange(client, scope, 'shift-assignments');
  for (const resource of ['shifts', 'shift-assignments', 'notifications'] as const) assert.equal(client.getQueryState(resourceKeys.list(scope, resource, {}))?.isInvalidated, true);
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'contracts', {}))?.isInvalidated, false);
});
