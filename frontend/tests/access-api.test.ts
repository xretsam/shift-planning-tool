import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient } from '@tanstack/react-query';
import { canAccessFeature, canManagePlanning } from '../src/app/router/featureAccess.ts';
import { visibleNavigation } from '../src/app/router/navigation.ts';
import { canReadResource } from '../src/app/session/resourceAccess.ts';
import { canEditRecord, canEditRecordField, canRunRecordAction, canSaveRecord } from '../src/features/admin-data/model/access.ts';
import { getResource } from '../src/features/admin-data/model/resources.ts';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { allPages, pagination, queryPath } from '../src/shared/api/pagination.ts';
import { resourcePage } from '../src/shared/api/resourceApi.ts';
import { listQuery, resourceKeys, retryApiQuery, invalidateResourceChange, isCurrentMutation, currentAccountKey, type QueryScope } from '../src/app/api/resourceQueries.ts';
import { cacheSessionGeneration, advanceCacheSession } from '../src/app/session/cacheSession.ts';
import type { Permission } from '../src/app/session/authorization.ts';

function account(permissions: Permission[], extras: Partial<QueryScope['user']> = {}): QueryScope['user'] {
  return { id: 7, departmentId: 2, active: true, roles: ['CUSTOM_ROLE'], permissions, maxAssignableRoleLevel: 10, ...extras };
}
const signal = new AbortController().signal;

test('navigation and direct-route policy match for employee, manager, administrator, and custom roles', () => {
  const employee = account(['SHIFT_VIEW', 'USER_VIEW', 'DEPARTMENT_VIEW']);
  const manager = account([...employee.permissions, 'SHIFT_ASSIGN', 'SHIFT_EDIT', 'ROLE_ASSIGN']);
  assert.equal(canManagePlanning(employee), false);
  assert.equal(canManagePlanning(manager), true);
  for (const user of [employee, manager, account(['AUDIT_LOG_VIEW']), account([], { roles: ['SYSTEM_ADMIN'] }), account([])]) {
    const links = visibleNavigation(user).flatMap(group => group.items.map(item => item.path));
    for (const [feature, path] of [['audit', '/audit-history'], ['roles', '/roles'], ['schedule', '/my-schedule'], ['adminData', '/admin/data'], ['shifts', '/shifts'], ['users', '/users']] as const) {
      assert.equal(links.includes(path), canAccessFeature(user, feature), feature);
    }
  }
  assert.equal(canAccessFeature(employee, 'audit'), false);
  assert.equal(canAccessFeature(manager, 'roles'), true);
  assert.equal(canAccessFeature(account(['AUDIT_LOG_VIEW']), 'audit'), true);
  assert.equal(canAccessFeature(account(['SYSTEM_ADMIN']), 'adminData'), false);
  assert.equal(canAccessFeature(account([], { active: false }), 'profile'), false);
  assert.equal(visibleNavigation(undefined).length, 0);
});

test('record edits and lifecycle actions enforce permissions, scope, ownership, levels, and time', () => {
  const manager = account(['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_ASSIGN', 'ROLE_EDIT', 'USER_EDIT', 'USER_ACTIVATE']);
  const now = Date.parse('2026-10-11T12:00:00Z');
  const shift = { id: 1, departmentId: 2, status: 'DRAFT', startDateTime: '2026-10-11T22:00:00Z' };
  assert.equal(canEditRecord(manager, getResource('shifts'), shift, now), true);
  assert.equal(canRunRecordAction(manager, getResource('shifts'), shift, 'publish', now), true);
  assert.equal(canRunRecordAction(manager, getResource('shifts'), { ...shift, departmentId: 3 }, 'publish', now), false);
  assert.equal(canRunRecordAction(manager, getResource('shifts'), { ...shift, status: 'OPEN' }, 'publish', now), false);
  assert.equal(canRunRecordAction(manager, getResource('shifts'), shift, 'cancelShift', Date.parse('2026-10-11T22:00:00Z')), false);
  assert.equal(canEditRecord(manager, getResource('shifts'), { ...shift, startDateTime: 'unknown' }, now), false);
  assert.equal(canEditRecord(account(['SYSTEM_ADMIN']), getResource('shifts'), shift, now), false);
  assert.equal(canRunRecordAction(manager, getResource('users'), { id: 7, active: false, departmentId: 2 }, 'activate'), false);
  assert.equal(canRunRecordAction(manager, getResource('users'), { id: 8, active: false, departmentId: 3 }, 'activate'), false);
  assert.equal(canRunRecordAction(manager, getResource('users'), { id: 8, active: false, departmentId: 2 }, 'activate'), true);
  assert.equal(canRunRecordAction(manager, getResource('notifications'), { id: 1, read: false, recipientUserId: 7 }, 'read'), true);
  assert.equal(canRunRecordAction(manager, getResource('notifications'), { id: 1, read: false, recipientUserId: 8 }, 'read'), false);
  assert.equal(canSaveRecord(manager, getResource('users'), { id: 7, departmentId: 2 }, { email: 'changed@example.com' }), false);
  assert.equal(canSaveRecord(manager, getResource('users'), { id: 8, departmentId: 2 }, { departmentId: 3 }), false);
  assert.equal(canEditRecordField(manager, getResource('users'), { id: 7 }, 'email'), false);
  assert.equal(canEditRecordField(manager, getResource('users'), { id: 7 }, 'firstName'), true);
  assert.equal(canEditRecordField(manager, getResource('users'), { id: 8 }, 'departmentId'), false);
  assert.equal(canEditRecordField(account(['USER_EDIT', 'SYSTEM_ADMIN']), getResource('users'), { id: 7 }, 'email'), true);
  const role = { id: 9, systemManaged: false, managementLevel: 10, permissions: ['USER_EDIT'] };
  assert.equal(canEditRecord(manager, getResource('roles'), role), true);
  assert.equal(canEditRecord(manager, getResource('roles'), { ...role, managementLevel: 11 }), false);
  assert.equal(canEditRecord(manager, getResource('roles'), { ...role, systemManaged: true }), false);
  assert.equal(canSaveRecord(manager, getResource('roles'), role, { managementLevel: 10, maxAssignableRoleLevel: 10, permissions: ['SYSTEM_ADMIN'] }), false);
});

test('API writes preserve auth, request options, signals, JSON and body-free actions; DELETE handles 204', async () => {
  const original = globalThis.fetch;
  const calls: RequestInit[] = [];
  try {
    globalThis.fetch = async (_input, init) => { calls.push(init!); return new Response(null, { status: 204 }); };
    const api = new ApiClient('', { authorizeRequest: async headers => { headers.set('Authorization', 'Bearer provider'); } });
    assert.equal(await api.delete('/api/departments/1', { signal, headers: { 'X-Request-Id': 'r1' } }), undefined);
    await api.post('/api/shifts/1/publish');
    await api.patch('/api/shift-assignments/1/cancel');
    await api.put('/api/contracts/1', { status: 'ACTIVE' }, { signal, headers: { 'X-Request-Id': 'r2' } });
    assert.deepEqual(calls.map(call => call.method), ['DELETE', 'POST', 'PATCH', 'PUT']);
    assert.equal(calls[0].signal, signal);
    assert.equal(new Headers(calls[0].headers).get('Authorization'), 'Bearer provider');
    assert.equal(new Headers(calls[0].headers).get('X-Request-Id'), 'r1');
    assert.equal(calls[1].body, undefined);
    assert.equal(new Headers(calls[1].headers).has('Content-Type'), false);
    assert.equal(calls[2].body, undefined);
    assert.deepEqual(JSON.parse(calls[3].body as string), { status: 'ACTIVE' });
    assert.equal(new Headers(calls[3].headers).get('Content-Type'), 'application/json');
    assert.equal(new Headers(calls[3].headers).get('X-Request-Id'), 'r2');
  } finally { globalThis.fetch = original; }
});

test('pagination and filters preserve false/zero, repeated sorting and encoded names', () => {
  const url = new URL(queryPath('/api/users', { active: false, page: 0, name: 'Ops & Admin', sort: ['id,asc', 'fullName,desc'], empty: '', missing: undefined }), 'http://localhost');
  assert.equal(url.searchParams.get('active'), 'false');
  assert.equal(url.searchParams.get('page'), '0');
  assert.equal(url.searchParams.get('name'), 'Ops & Admin');
  assert.deepEqual(url.searchParams.getAll('sort'), ['id,asc', 'fullName,desc']);
  assert.equal(url.searchParams.has('missing'), false);
  assert.deepEqual(pagination(), { page: 0, size: 20 });
  for (const request of [{ page: -1 }, { page: 0.5 }, { size: 101 }, { size: 0 }]) assert.throws(() => pagination(request), RangeError);
});

test('all-page fetching includes every calendar page and aborts before subsequent requests', async () => {
  const pages: number[] = [];
  const rows = await allPages(async (page, size) => { pages.push(page); assert.equal(size, 100); return { content: [page], page, size, totalPages: 3, totalElements: 3 }; });
  assert.deepEqual(rows, [0, 1, 2]);
  assert.deepEqual(pages, [0, 1, 2]);
  const controller = new AbortController();
  let requests = 0;
  await assert.rejects(allPages(async (page, size, received) => {
    requests++; assert.equal(received, controller.signal); controller.abort();
    return { content: [page], page, size, totalPages: 3, totalElements: 3 };
  }, controller.signal), error => error instanceof Error && error.name === 'AbortError');
  assert.equal(requests, 1);
});

test('typed resource queries use backend filter shapes and normalize non-paginated roles', async () => {
  const original = globalThis.fetch;
  let url = '';
  try {
    globalThis.fetch = async input => { url = String(input); return new Response(JSON.stringify([{ id: 1 }, { id: 2 }, { id: 3 }])); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const roles = await resourcePage(api, 'roles', { page: 1, size: 2 }, signal);
    assert.equal(url, '/api/roles');
    assert.deepEqual(roles.content, [{ id: 3 }]); assert.equal(roles.totalPages, 2);
    globalThis.fetch = async input => { url = String(input); return new Response(JSON.stringify({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })); };
    await resourcePage(api, 'shift-assignments', { assignedUserId: 7, dateFrom: '2026-10-01' }, signal);
    assert.equal(new URL(url, 'http://localhost').searchParams.get('assignedUserId'), '7');
    assert.equal(new URL(url, 'http://localhost').searchParams.has('filter'), false);
  } finally { globalThis.fetch = original; }
});

test('queries separate accounts and permission scopes; denied access and permanent errors do not retry', async () => {
  const user = account(['DEPARTMENT_VIEW']);
  const scope: QueryScope = { mode: 'stub', subject: 'a', user };
  const original = globalThis.fetch;
  try {
    let requests = 0;
    globalThis.fetch = async () => { requests++; return new Response('{}'); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const options = listQuery(api, scope, 'users', {});
    assert.equal(options.enabled, false);
    assert.throws(() => options.queryFn({ signal }), ApiError);
    assert.equal(requests, 0);
    assert.equal(canReadResource(user, 'notifications'), true);
    assert.equal(canReadResource(user, 'audit-logs'), false);
    assert.notDeepEqual(resourceKeys.list(scope, 'departments', {}), resourceKeys.list({ ...scope, subject: 'b' }, 'departments', {}));
    assert.notDeepEqual(resourceKeys.list(scope, 'departments', {}), resourceKeys.list({ ...scope, user: { ...user, departmentId: 3 } }, 'departments', {}));
    for (const status of [400, 401, 403, 404, 409]) assert.equal(retryApiQuery(0, new ApiError('', status)), false);
    assert.equal(retryApiQuery(0, new ApiError('', 503)), true);
    assert.equal(retryApiQuery(1, new ApiError('', 503)), false);
  } finally { globalThis.fetch = original; }
});

test('mutations refresh dependent staffing data without touching another account and ignore ended sessions', async () => {
  const client = new QueryClient();
  const scope: QueryScope = { mode: 'stub', subject: 'a', user: account(['SHIFT_VIEW']) };
  const other: QueryScope = { ...scope, subject: 'b', user: account(['SHIFT_VIEW'], { id: 8 }) };
  client.setQueryData(currentAccountKey(scope), scope.user);
  for (const context of [scope, other]) for (const resource of ['shifts', 'shift-assignments', 'notifications', 'departments'] as const) {
    client.setQueryData(resourceKeys.list(context, resource, resource === 'notifications' ? { userId: context.user.id! } : {}), []);
  }
  await invalidateResourceChange(client, scope, 'shift-assignments');
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'shifts', {}))?.isInvalidated, true);
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'notifications', { userId: scope.user.id! }))?.isInvalidated, true);
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'departments', {}))?.isInvalidated, false);
  assert.equal(client.getQueryState(resourceKeys.list(other, 'shifts', {}))?.isInvalidated, false);
  const generation = cacheSessionGeneration(client);
  assert.equal(isCurrentMutation(client, scope, generation), true);
  advanceCacheSession(client); // Logout/login to the same account is still a new session.
  assert.equal(isCurrentMutation(client, scope, generation), false);
  client.setQueryData(currentAccountKey(scope), { ...scope.user, permissions: [] });
  assert.equal(isCurrentMutation(client, scope, cacheSessionGeneration(client)), false);
  client.clear();
});
