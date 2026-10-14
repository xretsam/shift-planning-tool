import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient } from '@tanstack/react-query';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { overviewWindow, overviewGroups, overviewSteps, personalUpcoming, managementUpcoming, managementSummary, canLoadPersonalOverview, canLoadManagementOverview, canLoadOverviewStaffing, overviewPlanningPath } from '../src/features/overview/model/overview.ts';
import { personalOverviewQuery, managementOverviewQuery, overviewStaffingQuery, overviewNotificationsQuery } from '../src/features/overview/api/overviewQueries.ts';
import { invalidateResourceChange, type QueryScope } from '../src/app/api/resourceQueries.ts';
import type { Actor, Assignment, Shift } from '../src/features/shift-planning/model/planning';

const now = Date.parse('2030-11-15T04:00:00Z');
const window = overviewWindow(now);
const actor: Actor = { id: 8, active: true, departmentId: 2, permissions: ['SHIFT_VIEW', 'USER_VIEW'], maxAssignableRoleLevel: 0 };
const manager: Actor = { ...actor, permissions: [...actor.permissions!, 'SHIFT_ASSIGN', 'SHIFT_EDIT'] };
const globalManager: Actor = { ...manager, permissions: [...manager.permissions!, 'SHIFT_VIEW_ALL'] };
const assignment: Assignment = { id: 1, assignedUserId: 8, shiftId: 2, departmentId: 2, status: 'ASSIGNED', shiftStartDateTime: '2030-11-15T08:00:00Z', shiftEndDateTime: '2030-11-15T16:00:00Z' };
const shift: Shift = { id: 2, departmentId: 2, status: 'OPEN', requiredWorkers: 3, startDateTime: assignment.shiftStartDateTime, endDateTime: assignment.shiftEndDateTime };
const api = new ApiClient('', { authorizeRequest: async () => {} });
const scope = (user: Actor): QueryScope => ({ mode: 'stub', subject: 'actor', user });

test('overview uses a seven-day UTC window and requests yesterday to include overnight work', () => {
  assert.deepEqual(window, { today: '2030-11-15', dateFrom: '2030-11-14', dateTo: '2030-11-21', end: Date.parse('2030-11-22T00:00:00Z') });
  assert.equal(overviewWindow(Date.parse('2030-12-31T23:59:59Z')).dateTo, '2031-01-06');
  assert.match(overviewPlanningPath(window, 'DRAFT'), /dateFrom=2030-11-14.*status=DRAFT/);
});

test('personal summaries keep ownership and active status, exclude ended work, and order ongoing overnight work first', () => {
  const overnight: Assignment = { ...assignment, id: 2, shiftStartDateTime: '2030-11-14T22:00:00Z', shiftEndDateTime: '2030-11-15T06:00:00Z' };
  const records = [assignment, overnight, { ...assignment, id: 3, assignedUserId: 9 }, { ...assignment, id: 4, status: 'CANCELLED' as const },
    { ...assignment, id: 5, shiftEndDateTime: '2030-11-15T04:00:00Z' }, { ...assignment, id: 6, shiftStartDateTime: '2030-11-22T00:00:00Z', shiftEndDateTime: '2030-11-22T08:00:00Z' },
    { ...assignment, id: 7, shiftStartDateTime: '2030-11-15T08:00:00', shiftEndDateTime: '2030-11-15T16:00:00' }, assignment];
  assert.deepEqual(personalUpcoming(actor, records, window, now).map(row => row.id), [2, 1]);
  assert.deepEqual(personalUpcoming({ ...globalManager, permissions: [...globalManager.permissions!, 'SYSTEM_ADMIN'] }, records, window, now).map(row => row.id), [2, 1]);
  assert.deepEqual(personalUpcoming({ ...actor, active: false }, records, window, now), []);
});

test('management summaries respect departments, future drafts, live instants, and unique records', () => {
  const rows = [shift, shift, { ...shift, id: 3, departmentId: 3 }, { ...shift, id: 4, status: 'CANCELLED' as const },
    { ...shift, id: 5, status: 'DRAFT' as const }, { ...shift, id: 6, status: 'DRAFT' as const, startDateTime: '2030-11-15T00:00:00Z' },
    { ...shift, id: 7, startDateTime: '2030-11-14T22:00:00Z', endDateTime: '2030-11-15T06:00:00Z' }];
  assert.deepEqual(managementUpcoming(manager, rows, window, now).map(row => row.id), [7, 2, 5]);
  assert.deepEqual(managementUpcoming(globalManager, rows, window, now).map(row => row.id), [7, 2, 3, 5]);
  const selected = managementUpcoming(manager, rows, window, now);
  const staffing = [assignment, assignment, { ...assignment, id: 2, assignedUserId: 9 }, { ...assignment, id: 3, status: 'DECLINED' as const },
    { ...assignment, id: 4, departmentId: 3 }, { ...assignment, id: 5, shiftId: 100 }];
  const result = managementSummary(manager, selected, staffing, now);
  assert.deepEqual({ upcoming: result.upcoming, drafts: result.drafts, open: result.open, remaining: result.remaining }, { upcoming: 3, drafts: 1, open: 1, remaining: 1 });
  assert.equal(managementSummary(manager, selected, undefined, now).remaining, undefined);
  assert.equal(managementSummary({ ...actor, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT'] }, selected, staffing, now).remaining, undefined);
  assert.equal(managementSummary(manager, [{ ...shift, requiredWorkers: undefined }], staffing, now).remaining, undefined);
});

test('overview query access uses effective permissions and handles missing department information without sending unsupported requests', () => {
  assert.equal(canLoadPersonalOverview(actor), true); assert.equal(canLoadManagementOverview(actor), false);
  assert.equal(canLoadManagementOverview(manager), true); assert.equal(canLoadOverviewStaffing(manager), true);
  assert.equal(canLoadOverviewStaffing({ ...manager, permissions: ['SHIFT_VIEW', 'SHIFT_EDIT'] }), false);
  const missing = { ...manager, departmentId: undefined };
  assert.equal(canLoadPersonalOverview(missing), false); assert.equal(canLoadManagementOverview(missing), false);
  assert.equal(canLoadPersonalOverview({ ...actor, departmentId: undefined }), true);
  assert.equal(canLoadManagementOverview({ ...globalManager, departmentId: undefined }), true);
  assert.equal(canLoadManagementOverview({ ...actor, permissions: ['SYSTEM_ADMIN'], roles: ['SYSTEM_ADMIN'] }), false);
  const denied = overviewStaffingQuery(api, scope(actor), window);
  assert.equal(denied.enabled, false); assert.throws(() => denied.queryFn({ signal: new AbortController().signal }), ApiError);
});

test('shortcuts and guide keep employee and contract access when department access is absent, and protect role/audit/admin links', () => {
  const paths = overviewGroups(actor).flatMap(group => group.links.map(link => link.path));
  assert(paths.includes('/users')); assert(paths.includes('/contracts')); assert(paths.includes('/my-contracts')); assert(paths.includes('/notifications'));
  assert(!paths.includes('/departments')); assert(!paths.includes('/roles')); assert(!paths.includes('/audit-history')); assert(!paths.includes('/admin/data'));
  assert.equal(overviewSteps(actor).length, 0); assert.equal(overviewSteps(manager).length, 2);
  assert.deepEqual(overviewGroups({ ...actor, active: false }), []);
  const custom = overviewGroups({ ...actor, permissions: ['ROLE_ASSIGN', 'AUDIT_LOG_VIEW'] }).flatMap(group => group.links.map(link => link.path));
  assert(custom.includes('/roles')); assert(custom.includes('/audit-history')); assert(!custom.includes('/users'));
});

test('summary queries follow every page, force personal scope, pass abort signals, and use only supported filters', async () => {
  const original = globalThis.fetch; const requests: { url: URL; signal: AbortSignal | null | undefined }[] = [];
  try {
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input), 'http://localhost');requests.push({ url, signal: init?.signal });
      const page = Number(url.searchParams.get('page'));return new Response(JSON.stringify({ content: [{ ...assignment, id: page + 1 }], page, size: 100, totalElements: 205, totalPages: 3 }));
    };
    const query = personalOverviewQuery(api, scope(globalManager), window); const signal = new AbortController().signal;
    const rows = await query.queryFn({ signal });assert.equal(rows.length, 3);
    assert.deepEqual(requests.map(request => request.url.searchParams.get('page')), ['0', '1', '2']);
    assert(requests.every(request => request.url.searchParams.get('assignedUserId') === '8' && request.url.searchParams.get('size') === '100' && request.signal === signal));
    assert.equal(query.refetchInterval, 60_000);assert.equal(query.refetchIntervalInBackground, false);
    requests.length = 0;
    await managementOverviewQuery(api, scope(manager), window).queryFn({ signal });assert(requests.every(request => request.url.searchParams.get('departmentId') === '2'));
    requests.length = 0;
    await overviewNotificationsQuery(api, scope(globalManager)).queryFn({ signal });
    assert.equal(requests[0].url.searchParams.get('userId'), '8'); assert.equal(requests[0].url.searchParams.get('size'), '3'); assert.equal(requests[0].url.searchParams.has('read'), false);
    const controller = new AbortController();controller.abort();requests.length = 0;
    await assert.rejects(query.queryFn({ signal: controller.signal }), { name: 'AbortError' });assert.equal(requests.length, 0);
  } finally { globalThis.fetch = original; }
});

test('overview caches are isolated by account and authority and refresh through existing resource invalidation', async () => {
  const client = new QueryClient(); const current = scope(manager);
  const factories = [personalOverviewQuery(api, current, window), managementOverviewQuery(api, current, window), overviewStaffingQuery(api, current, window), overviewNotificationsQuery(api, current)];
  for (const query of factories) client.setQueryData(query.queryKey, []);
  assert.notDeepEqual(factories[0].queryKey, personalOverviewQuery(api, { ...current, subject: 'other' }, window).queryKey);
  assert.notDeepEqual(factories[1].queryKey, managementOverviewQuery(api, scope(globalManager), window).queryKey);
  await invalidateResourceChange(client, current, 'shift-assignments');
  assert(client.getQueryCache().getAll().every(query => query.state.isInvalidated));client.clear();
});
