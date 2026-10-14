import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { QueryClient } from '@tanstack/react-query';
import { resourcePage } from '../src/shared/api/resourceApi.ts';
import { allPages } from '../src/shared/api/pagination.ts';
import { resourceKeys, invalidateResourceChange, isCurrentMutation, currentAccountKey } from '../src/app/api/resourceQueries.ts';
import { cacheSessionGeneration, advanceCacheSession } from '../src/app/session/cacheSession.ts';
import { canAccessFeature } from '../src/app/router/featureAccess.ts';
import { contractListRequest } from '../src/features/contracts/model/contracts.ts';
import { canViewMySchedule, canViewMyContracts, canViewOwnAssignment, canDeclineOwnAssignment, canViewOwnContract, myScheduleRequest, myCalendarRequest, invalidScheduleFilters, personalCalendarWindow } from '../src/features/employee-workspace/model/workspace.ts';
import { declineOwnAssignment } from '../src/features/employee-workspace/api/declineAssignment.ts';
import type { Actor, Assignment } from '../src/features/shift-planning/model/planning';

const now = Date.parse('2026-10-14T10:00:00Z');
const actor: Actor = { id: 8, active: true, permissions: ['USER_VIEW', 'SHIFT_VIEW'], departmentId: 2, maxAssignableRoleLevel: 0 };
const assignment: Assignment = { id: 5, assignedUserId: 8, shiftId: 4, departmentId: 2, shiftDate: '2026-10-15', shiftStartDateTime: '2026-10-15T22:00:00Z', shiftEndDateTime: '2026-10-16T06:00:00Z', status: 'ASSIGNED', timeZone: 'UTC' };

test('personal resource ownership remains strict for globally privileged and department-scoped accounts', () => {
  const admin: Actor = { ...actor, permissions: ['SYSTEM_ADMIN', 'USER_VIEW', 'USER_VIEW_ALL', 'USER_EDIT', 'SHIFT_VIEW', 'SHIFT_VIEW_ALL', 'SHIFT_ASSIGN'] };
  for (const account of [actor, admin]) {
    assert.equal(canViewOwnAssignment(account, assignment), true);
    assert.equal(canViewOwnAssignment(account, { ...assignment, assignedUserId: 9 }), false);
    assert.equal(canViewOwnContract(account, { id: 4, userId: 8 }), true);
    assert.equal(canViewOwnContract(account, { id: 4, userId: 9 }), false);
    assert.equal(canDeclineOwnAssignment(account, { ...assignment, assignedUserId: 9 }, now), false);
  }
  assert.equal(canViewMySchedule({ ...actor, id: undefined }), false);
  assert.equal(canViewMyContracts({ ...actor, active: false }), false);
  assert.equal(canViewOwnAssignment(actor, { ...assignment, id: 0 }), false);
  assert.equal(canViewOwnContract(actor, { id: -1, userId: 8 }), false);
  assert.equal(canAccessFeature({ ...actor, permissions: ['USER_VIEW'] }, 'myContracts'), true);
  assert.equal(canAccessFeature({ ...actor, permissions: ['SHIFT_VIEW'] }, 'myContracts'), false);
  assert.equal(canViewMyContracts({ ...actor, permissions: ['SHIFT_VIEW'] }), false);
});

test('declining requires an owned active assignment strictly before its explicit start instant', () => {
  assert.equal(canDeclineOwnAssignment(actor, assignment, now), true);
  for (const status of ['DECLINED', 'CANCELLED'] as const) assert.equal(canDeclineOwnAssignment(actor, { ...assignment, status }, now), false);
  assert.equal(canDeclineOwnAssignment(actor, assignment, Date.parse(assignment.shiftStartDateTime!)), false);
  assert.equal(canDeclineOwnAssignment(actor, { ...assignment, shiftStartDateTime: '2026-10-15T22:00:00' }, now), false);
  assert.equal(canDeclineOwnAssignment({ ...actor, active: false }, assignment, now), false);
  assert.equal(canDeclineOwnAssignment({ ...actor, permissions: [] }, assignment, now), false);
});

test('personal requests always force the account ID and intersect calendar ranges with valid date filters', () => {
  const params = new URLSearchParams('assignedUserId=99&userId=99&departmentId=99&shiftId=99&status=DECLINED&dateFrom=2026-10-10&dateTo=2026-10-20&page=1&size=10');
  const request = myScheduleRequest(params, actor.id!);
  assert.equal(request.assignedUserId, 8); assert.equal('departmentId' in request, false); assert.equal('shiftId' in request, false);
  assert.equal(request.status, 'DECLINED'); assert.equal(request.page, 1); assert.equal(request.size, 10);
  const range = myCalendarRequest(params, actor.id!, '2026-10-14');
  assert.equal(range.assignedUserId, 8); assert.equal(range.dateFrom, '2026-10-10'); assert.equal(range.dateTo, '2026-10-20'); assert.equal('page' in range, false);
  assert.equal(contractListRequest(new URLSearchParams('userId=99'), actor.id!).userId, 8);
  for (const invalid of ['status=OPEN', 'dateFrom=2026-02-30', 'dateFrom=2026-10-20&dateTo=2026-10-10']) assert.equal(invalidScheduleFilters(new URLSearchParams(invalid)), true);
});

test('calendar time stays UTC with overnight, seconds and nonzero offsets, rejecting offset-free legacy values', () => {
  assert.deepEqual(personalCalendarWindow(assignment), { start: '22:00', end: '06:00', nextDay: true });
  assert.deepEqual(personalCalendarWindow({ ...assignment, shiftStartDateTime: '2026-10-16T03:00:30+05:00', shiftEndDateTime: '2026-10-16T11:00:30+05:00' }), { start: '22:00:30', end: '06:00:30', nextDay: true });
  assert.equal(personalCalendarWindow({ ...assignment, shiftEndDateTime: undefined }), undefined);
  assert.equal(personalCalendarWindow({ ...assignment, shiftStartDateTime: '2026-10-15T22:00:00' }), undefined);
  assert.equal(personalCalendarWindow({ ...assignment, shiftEndDateTime: assignment.shiftStartDateTime }), undefined);
});

test('decline uses a bodyless PATCH and blocks foreign or invalid identity before any request', async () => {
  const original = globalThis.fetch; const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body }); return new Response(JSON.stringify({ ...assignment, status: 'DECLINED' })); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const result = await declineOwnAssignment(api, 8, assignment);
    assert.equal(result.status, 'DECLINED'); assert.deepEqual(calls, [{ path: '/api/shift-assignments/5/decline', method: 'PATCH', body: undefined }]);
    assert.throws(() => declineOwnAssignment(api, 9, assignment), /workspace.ownOnly/);
    assert.throws(() => declineOwnAssignment(api, 0, assignment), /workspace.ownOnly/);
    assert.equal(calls.length, 1);
    globalThis.fetch = async () => new Response(JSON.stringify({ errorCode: 'SHIFT_ASSIGNMENT_ALREADY_PROCESSED', message: 'Processed' }), { status: 400 });
    await assert.rejects(declineOwnAssignment(api, 8, assignment), error => error instanceof ApiError && error.errorCode === 'SHIFT_ASSIGNMENT_ALREADY_PROCESSED');
  } finally { globalThis.fetch = original; }
});

test('personal calendars load every assignment page and decline invalidates both personal and management caches', async () => {
  const original = globalThis.fetch; const urls: URL[] = [];
  try {
    globalThis.fetch = async input => {
      const url = new URL(String(input), 'http://localhost'); urls.push(url); const page = Number(url.searchParams.get('page'));
      return new Response(JSON.stringify({ content: page === 0 ? Array.from({ length: 100 }, (_, i) => ({ ...assignment, id: i + 1 })) : [{ ...assignment, id: 101 }], page, size: 100, totalElements: 101, totalPages: 2 }));
    };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const range = myCalendarRequest(new URLSearchParams('assignedUserId=99'), 8, '2026-10-14');
    const rows = await allPages((page, size, signal) => resourcePage(api, 'shift-assignments', { ...range, page, size }, signal));
    assert.equal(rows.length, 101); assert.equal(urls.length, 2); for (const url of urls) assert.equal(url.searchParams.get('assignedUserId'), '8');
  } finally { globalThis.fetch = original; }
  const client = new QueryClient(); const scope = { mode: 'stub', subject: 'dev-alice', user: actor };
  const personal = resourceKeys.list(scope, 'shift-assignments', myScheduleRequest(new URLSearchParams(), 8));
  const management = resourceKeys.list(scope, 'shift-assignments', { shiftId: 4 });
  for (const key of [personal, management, resourceKeys.detail(scope, 'shifts', 4)]) client.setQueryData(key, []);
  client.setQueryData(currentAccountKey(scope), actor); const generation = cacheSessionGeneration(client);
  await invalidateResourceChange(client, scope, 'shift-assignments');
  for (const key of [personal, management, resourceKeys.detail(scope, 'shifts', 4)]) assert.equal(client.getQueryState(key)?.isInvalidated, true);
  advanceCacheSession(client); assert.equal(isCurrentMutation(client, scope, generation), false);
});
