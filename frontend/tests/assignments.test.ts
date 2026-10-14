import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient } from '@tanstack/react-query';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { resourceKeys } from '../src/app/api/resourceQueries.ts';
import { staffingSummary, assignmentBlockReason, canCheckEligibility, overlapRequest, overlappingAssignments, employeeBlockReason, assignmentError, assignmentErrorHint } from '../src/features/assignments/model/assignments.ts';
import { executeAssignmentOperation } from '../src/features/assignments/api/assignmentsApi.ts';
import { refreshAfterAssignmentConflict } from '../src/features/assignments/api/assignmentRecovery.ts';
import { canAssignShift, canCancelAssignment, type Shift, type Actor, type Assignment } from '../src/features/shift-planning/model/planning.ts';
import type { Contract } from '../src/features/contracts/model/contracts';

const now = Date.parse('2026-10-14T10:00:00Z');
const actor: Actor = { id: 1, active: true, departmentId: 2, permissions: ['SHIFT_VIEW', 'SHIFT_ASSIGN', 'USER_VIEW'], maxAssignableRoleLevel: 0 };
const shift: Shift = { id: 5, departmentId: 2, date: '2026-10-15', startDateTime: '2026-10-15T22:00:00Z', endDateTime: '2026-10-16T06:00:00Z', requiredWorkers: 2, status: 'OPEN', timeZone: 'UTC' };
const employee: Actor = { id: 8, active: true, departmentId: 2, fullName: 'Employee', permissions: [], maxAssignableRoleLevel: 0 };
const contract: Contract = { id: 3, userId: 8, status: 'ACTIVE', validFrom: '2026-10-15', validTo: '2026-10-15' };
const assignment: Assignment = { id: 7, shiftId: 10, assignedUserId: 8, departmentId: 2, status: 'ASSIGNED', shiftStartDateTime: '2026-10-16T01:00:00Z', shiftEndDateTime: '2026-10-16T08:00:00Z', timeZone: 'UTC' };

test('staffing totals count active assignments and retain declined/cancelled history separately', () => {
  const rows = [assignment, { ...assignment, id: 8, status: 'DECLINED' as const }, { ...assignment, id: 9, status: 'CANCELLED' as const }];
  assert.deepEqual(staffingSummary(shift, rows), { active: 1, required: 2, remaining: 1, cancelled: 1, declined: 1 });
  assert.equal(staffingSummary({ ...shift, requiredWorkers: 1 }, [assignment, assignment]).remaining, 0);
});

test('assignment blockers explain lifecycle, capacity and partial staffing scopes', () => {
  assert.equal(assignmentBlockReason(actor, shift, [], now), undefined);
  assert.equal(assignmentBlockReason(actor, { ...shift, status: 'DRAFT' }, [], now), 'assignments.publishFirst');
  assert.equal(assignmentBlockReason(actor, { ...shift, status: 'CANCELLED' }, [], now), 'assignments.cancelledShift');
  assert.equal(assignmentBlockReason(actor, { ...shift, startDateTime: '2026-10-14T10:00:00Z' }, [], now), 'assignments.started');
  assert.equal(assignmentBlockReason(actor, shift, undefined, now), 'assignments.staffingLoading');
  assert.equal(assignmentBlockReason(actor, shift, [assignment, assignment], now), 'assignments.capacityFull');
  const globalAssigner = { ...actor, permissions: ['SHIFT_VIEW', 'SHIFT_ASSIGN', 'SHIFT_ASSIGN_ALL', 'SHIFT_VIEW_ALL'] as Actor['permissions'] };
  assert.equal(canCheckEligibility(globalAssigner, { ...shift, departmentId: 3 }, { ...employee, departmentId: 3 }), false);
  assert.equal(canCheckEligibility(actor, shift, employee), true);
  assert.equal(canCheckEligibility(actor, shift, { ...employee, id: -1 }), false);
  assert.equal(canCheckEligibility({ ...actor, permissions: ['SHIFT_VIEW', 'SHIFT_ASSIGN'] }, shift, employee), false);
  assert.equal(canCheckEligibility({ ...actor, active: false }, shift, employee), false);
  assert.equal(canAssignShift(actor, { ...shift, id: undefined }, [], now), false);
  assert.equal(canAssignShift(actor, { ...shift, departmentId: undefined }, [], now), false);
  assert.equal(canCancelAssignment(actor, { ...assignment, id: -1 }, now), false);
});

test('contract preflight accepts inclusive shift dates and rejects inactive, foreign and incomplete data', () => {
  assert.equal(employeeBlockReason(shift, employee, [], contract, []), undefined);
  assert.equal(employeeBlockReason(shift, { ...employee, active: false }, [], contract, []), 'errors.backend.USER_INACTIVE');
  assert.equal(employeeBlockReason(shift, { ...employee, departmentId: 3 }, [], contract, []), 'errors.backend.USER_DEPARTMENT_MISMATCH');
  for (const invalid of [null, { ...contract, status: 'DRAFT' as const }, { ...contract, userId: 9 }, { ...contract, validFrom: '2026-10-16' }, { ...contract, validTo: '2026-10-14' }]) {
    assert.equal(employeeBlockReason(shift, employee, [], invalid, []), 'errors.backend.CONTRACT_NOT_ACTIVE');
  }
  assert.equal(employeeBlockReason(shift, employee, [], undefined, []), 'assignments.checksIncomplete');
  assert.equal(employeeBlockReason(shift, employee, [], contract, undefined), 'assignments.checksIncomplete');
  assert.equal(employeeBlockReason(shift, employee, [{ ...assignment, status: 'CANCELLED' }], contract, []), 'assignments.historyExists');
});

test('overlap checks include neighboring UTC dates, require complete instants, and allow touching endpoints', () => {
  assert.deepEqual(overlapRequest(shift, 8), { assignedUserId: 8, status: 'ASSIGNED', dateFrom: '2026-10-14', dateTo: '2026-10-16', sort: ['id,asc'] });
  assert.deepEqual(overlappingAssignments(shift, 8, [assignment]), [assignment]);
  assert.equal(employeeBlockReason(shift, employee, [], contract, [assignment]), 'errors.backend.SHIFT_ASSIGNMENT_OVERLAP');
  for (const row of [
    { ...assignment, shiftEndDateTime: shift.startDateTime, shiftStartDateTime: '2026-10-15T14:00:00Z' },
    { ...assignment, shiftStartDateTime: shift.endDateTime }, { ...assignment, assignedUserId: 9 },
    { ...assignment, status: 'CANCELLED' as const }, { ...assignment, status: 'DECLINED' as const }, { ...assignment, shiftId: shift.id },
  ]) assert.deepEqual(overlappingAssignments(shift, 8, [row]), []);
  assert.equal(overlappingAssignments(shift, 8, [{ ...assignment, shiftStartDateTime: '2026-10-16T01:00:00' }]), undefined);
  assert.equal(overlappingAssignments({ ...shift, endDateTime: undefined }, 8, []), undefined);
  const offset = { ...assignment, shiftStartDateTime: '2026-10-16T06:00:00+05:00', shiftEndDateTime: '2026-10-16T13:00:00+05:00' };
  assert.deepEqual(overlappingAssignments(shift, 8, [offset]), [offset]);
});

test('assignment and cancellation requests use generated payload fields and validate IDs', async () => {
  const original = globalThis.fetch; const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return new Response(JSON.stringify(assignment)); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await executeAssignmentOperation(api, { kind: 'assign', shift, assignedUserId: 8, assignments: [] });
    await executeAssignmentOperation(api, { kind: 'cancel', record: assignment });
    assert.deepEqual(calls, [{ path: '/api/shift-assignments', method: 'POST', body: { shiftId: 5, assignedUserId: 8 } }, { path: '/api/shift-assignments/7/cancel', method: 'PATCH', body: undefined }]);
    assert.throws(() => executeAssignmentOperation(api, { kind: 'assign', shift: { ...shift, id: 0 }, assignedUserId: 8, assignments: [] }));
    assert.throws(() => executeAssignmentOperation(api, { kind: 'assign', shift, assignedUserId: NaN, assignments: [] }));
  } finally { globalThis.fetch = original; }
});

test('backend conflicts include recovery guidance and refresh only relevant scoped caches', async () => {
  assert.match(assignmentError(new ApiError('Capacity', 409, 'SHIFT_CAPACITY_EXCEEDED')), /current staffing has been refreshed/);
  assert.match(assignmentError(new ApiError('Overlap', 409, 'SHIFT_ASSIGNMENT_OVERLAP')), /Choose another employee/);
  assert.match(assignmentError(new ApiError('Processed', 409, 'SHIFT_ASSIGNMENT_ALREADY_PROCESSED')), /current status/);
  assert.equal(assignmentErrorHint(new ApiError('Denied', 403, 'ACCESS_DENIED')), undefined);
  assert.equal(assignmentErrorHint(new ApiError('Unknown', 400, 'toString')), undefined);
  const client = new QueryClient(); const scope = { mode: 'stub', subject: 'test', user: actor };
  const resources = ['shifts', 'shift-assignments', 'users', 'contracts', 'notifications', 'roles'] as const;
  for (const resource of resources) client.setQueryData(resourceKeys.list(scope, resource, {}), []);
  await refreshAfterAssignmentConflict(client, scope, new ApiError('Denied', 403, 'ACCESS_DENIED'));
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'shifts', {}))?.isInvalidated, false);
  await refreshAfterAssignmentConflict(client, scope, new ApiError('Contract', 400, 'CONTRACT_NOT_ACTIVE'));
  for (const resource of resources.filter(name => name !== 'roles')) assert.equal(client.getQueryState(resourceKeys.list(scope, resource, {}))?.isInvalidated, true);
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'roles', {}))?.isInvalidated, false);
  const otherScope = { ...scope, subject: 'another-session' }; client.setQueryData(resourceKeys.list(otherScope, 'shifts', {}), []);
  await refreshAfterAssignmentConflict(client, scope, new ApiError('Started', 400, 'SHIFT_ALREADY_STARTED'));
  assert.equal(client.getQueryState(resourceKeys.list(otherScope, 'shifts', {}))?.isInvalidated, false);
});
