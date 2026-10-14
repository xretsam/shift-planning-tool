import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { roleSchema, roleDefaults, canCreateRole, canManageRole, canSaveRole, roleError, type Role } from '../src/features/roles/model/roles.ts';
import { executeRoleOperation, executeAuthorizedRoleOperation } from '../src/features/roles/api/rolesApi.ts';
import { auditListRequest, canLoadAuditTarget, auditTargetPath } from '../src/features/audit/model/audit.ts';
import { formatServerTimestamp } from '../src/shared/i18n/serverTime.ts';
import { listQuery, detailQuery, invalidateResourceChange, resourceKeys, currentAccountKey } from '../src/app/api/resourceQueries.ts';
import { QueryClient } from '@tanstack/react-query';
import type { components } from '../src/shared/api/generated/schema';

type Actor = components['schemas']['UserResponse'];
const actor: Actor = { id: 8, active: true, departmentId: 2, maxAssignableRoleLevel: 20,
  permissions: ['ROLE_CREATE', 'ROLE_EDIT', 'ROLE_DELETE', 'USER_VIEW', 'SHIFT_VIEW', 'AUDIT_LOG_VIEW'] };
const role: Role = { id: 3, name: 'Reader', description: 'Read users', systemManaged: false, managementLevel: 10, maxAssignableRoleLevel: 0, permissions: ['USER_VIEW'] };
const values = roleDefaults(role);
const api = new ApiClient('', { authorizeRequest: async () => {} });

test('role management requires base grants, current and proposed permissions, and authority levels', () => {
  assert.equal(canCreateRole(actor), true); assert.equal(canManageRole(actor, role, 'edit'), true); assert.equal(canManageRole(actor, role, 'delete'), true);
  assert.equal(canSaveRole(actor, values, role), true);
  for (const changed of [{ systemManaged: true }, { systemManaged: undefined }, { managementLevel: 21 }, { permissions: ['SYSTEM_ADMIN'] as Role['permissions'] }, { permissions: undefined }, { id: 0 }]) {
    assert.equal(canManageRole(actor, { ...role, ...changed }, 'edit'), false); assert.equal(canManageRole(actor, { ...role, ...changed }, 'delete'), false);
  }
  assert.equal(canSaveRole(actor, { ...values, permissions: ['SYSTEM_ADMIN'] }, role), false);
  assert.equal(canSaveRole(actor, { ...values, managementLevel: 21 }, role), false);
  assert.equal(canSaveRole(actor, { ...values, maxAssignableRoleLevel: 11 }, role), false);
  assert.equal(canSaveRole(actor, { ...values, managementLevel: 20, maxAssignableRoleLevel: 20 }), true);
  assert.equal(canManageRole({ ...actor, active: false }, role, 'edit'), false);
  assert.equal(canCreateRole({ ...actor, permissions: ['SYSTEM_ADMIN'], roles: ['SYSTEM_ADMIN'] }), false);
  assert.equal(canCreateRole({ ...actor, maxAssignableRoleLevel: undefined }), false);
  assert.equal(canManageRole({ ...actor, permissions: ['ROLE_DELETE', 'USER_VIEW'] }, role, 'edit'), false);
});

test('role forms normalize names and reject invalid grants and Java integer overflow', () => {
  assert.equal(roleSchema.parse({ ...values, name: ' Reader ' }).name, 'Reader');
  for (const changed of [{ name: ' ' }, { permissions: [] }, { permissions: ['UNKNOWN'] }, { managementLevel: -1 }, { managementLevel: 1.5 }, { managementLevel: 2147483648 }, { maxAssignableRoleLevel: 11 }])
    assert.equal(roleSchema.safeParse({ ...values, ...changed }).success, false);
  assert.equal(roleError(new ApiError('Role assigned to users', 400, 'VALIDATION_ERROR')), 'Role assigned to users');
  assert.match(roleError(new ApiError('duplicate', 409, 'DUPLICATE_ENTITY')), /already exists/);
});

test('roles send validated POST and full PUT payloads and bodyless DELETE', async () => {
  const original = globalThis.fetch; const requests: { path: string; init: RequestInit }[] = [];
  try {
    globalThis.fetch = async (input, init) => { requests.push({ path: String(input), init: init! }); return init?.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response(JSON.stringify(role)); };
    await executeRoleOperation(api, { kind: 'create', values }); await executeRoleOperation(api, { kind: 'update', record: role, values: { ...values, name: 'Renamed' } }); await executeRoleOperation(api, { kind: 'delete', record: role });
    assert.deepEqual(requests.map(request => [request.path, request.init.method]), [['/api/roles', 'POST'], ['/api/roles/3', 'PUT'], ['/api/roles/3', 'DELETE']]);
    assert.deepEqual(JSON.parse(requests[1].init.body as string), { ...values, name: 'Renamed' });
    assert.equal(requests[2].init.body, undefined);
  } finally { globalThis.fetch = original; }
});

test('role writes recheck server protection and abandon writes after a session change during lookup', async () => {
  const original = globalThis.fetch;
  try {
    let calls = 0; let current = true;
    globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ ...role, systemManaged: true })); };
    await assert.rejects(executeAuthorizedRoleOperation(api, actor, { kind: 'delete', record: role }, () => current), error => error instanceof ApiError && error.status === 403);
    assert.equal(calls, 1);
    globalThis.fetch = async () => { calls++; current = false; return new Response(JSON.stringify(role)); };
    await assert.rejects(executeAuthorizedRoleOperation(api, actor, { kind: 'update', record: role, values }, () => current), error => error instanceof ApiError && error.status === 403);
    assert.equal(calls, 2);
    await assert.rejects(executeAuthorizedRoleOperation(api, actor, { kind: 'create', values }, () => current), ApiError); assert.equal(calls, 2);
  } finally { globalThis.fetch = original; }
});

test('role changes invalidate employee and planning access, admin viewer, and current account', async () => {
  const client = new QueryClient(); const scope = { mode: 'stub', subject: 'actor', user: actor };
  for (const name of ['roles', 'users', 'contracts', 'shifts', 'shift-assignments', 'audit-logs'] as const) client.setQueryData(resourceKeys.resource(scope, name), []);
  client.setQueryData(currentAccountKey(scope), actor); client.setQueryData(['admin-data'], []);
  await invalidateResourceChange(client, scope, 'roles');
  for (const query of client.getQueryCache().getAll()) assert.equal(query.state.isInvalidated, true);
  client.clear();
});

test('audit lists use bounded newest-first pagination and require audit permission on list and detail queries', () => {
  assert.deepEqual(auditListRequest(new URLSearchParams('page=2&size=50&entityType=USER')), { page: 2, size: 50, sort: ['createdAt,desc', 'id,desc'] });
  assert.equal(auditListRequest(new URLSearchParams('size=101&page=-1')).size, 20);
  const scope = { mode: 'stub', subject: 'actor', user: { ...actor, permissions: ['SYSTEM_ADMIN'] as Actor['permissions'] } };
  const list = listQuery(api, scope, 'audit-logs', {}); const detail = detailQuery(api, scope, 'audit-logs', 1);
  assert.equal(list.enabled, false); assert.equal(detail.enabled, false);
  assert.throws(() => list.queryFn({ signal: new AbortController().signal }), ApiError);
  assert.throws(() => detail.queryFn({ signal: new AbortController().signal }), ApiError);
});

test('audit links require independent entity permission, fetched identity, employee scope, and actual assignment ownership', () => {
  assert.equal(canLoadAuditTarget({ ...actor, permissions: ['AUDIT_LOG_VIEW'] }, 'USER', 3), false);
  assert.equal(canLoadAuditTarget({ ...actor, permissions: ['USER_VIEW'] }, 'USER', 3), false);
  assert.equal(canLoadAuditTarget(actor, 'SHIFT', 0), false);
  assert.equal(auditTargetPath(actor, 'USER', 3, { id: 3, departmentId: 2 }), '/users/3');
  assert.equal(auditTargetPath(actor, 'USER', 3, { id: 3, departmentId: 4 }), undefined);
  assert.equal(auditTargetPath(actor, 'USER', 3, { id: 4, departmentId: 2 }), undefined);
  assert.equal(auditTargetPath(actor, 'CONTRACT', 3, { id: 3, userId: 8 }), '/contracts/3');
  assert.equal(auditTargetPath(actor, 'SHIFT', 3, { id: 3, departmentId: 4 }), undefined);
  assert.equal(auditTargetPath(actor, 'SHIFT_ASSIGNMENT', 3, { id: 3, assignedUserId: 8, departmentId: 4 }), '/my-schedule/assignments/3');
  assert.equal(auditTargetPath(actor, 'SHIFT_ASSIGNMENT', 3, { id: 3, assignedUserId: 9, departmentId: 2, shiftId: 5 }), '/shifts/5');
  assert.equal(auditTargetPath(actor, 'SHIFT_ASSIGNMENT', 3, { id: 3, assignedUserId: 9, departmentId: 4, shiftId: 5 }), undefined);
});

test('audit LocalDateTime preserves server wall time and offset-bearing timestamps retain UTC scheduling semantics', () => {
  assert.match(formatServerTimestamp('2030-11-15T12:30:00.123456'), /12:30.*server time/);
  assert.equal(formatServerTimestamp('2030-02-30T12:30:00'), '2030-02-30T12:30:00');
  assert.match(formatServerTimestamp('2030-11-15T15:30:00+03:00'), /12:30.*UTC/);
});
