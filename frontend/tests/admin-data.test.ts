import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasAdminRole } from '../src/app/session/hasAdminRole.ts';
import { editSchemas, resources, canEdit, buildUpdate, getResource } from '../src/features/admin-data/model/resources.ts';
import { listPath } from '../src/features/admin-data/api/adminDataApi.ts';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';

test('administrator access comes from the active backend account', () => {
  assert.equal(hasAdminRole(undefined), false);
  assert.equal(hasAdminRole({ active: true, roles: ['EMPLOYEE'] }), false);
  assert.equal(hasAdminRole({ active: false, roles: ['SYSTEM_ADMIN'] }), false);
  assert.equal(hasAdminRole({ active: true, roles: ['admin'] }), false);
  assert.equal(hasAdminRole({ active: true, roles: ['EMPLOYEE', 'SYSTEM_ADMIN'] }), true);
});

test('resource URLs only include supported filters and safely encode their values', () => {
  const path = listPath(getResource('departments'), 1, 20, { name: 'Operations & Logistics', userId: '1', injected: 'true' }, 1);
  const url = new URL(path, 'http://localhost');
  assert.equal(url.searchParams.get('name'), 'Operations & Logistics');
  assert.equal(url.searchParams.get('page'), '1');
  assert.equal(url.searchParams.has('userId'), false);
  assert.equal(url.searchParams.has('injected'), false);
  assert.equal(getResource('/untrusted-path').key, 'departments');
});

test('notifications default to the backend user ID and roles use their list endpoint', () => {
  assert.equal(new URL(listPath(getResource('notifications'), 0, 20, {}, 42), 'http://localhost').searchParams.get('userId'), '42');
  assert.equal(new URL(listPath(getResource('notifications'), 0, 20, { userId: '7' }, 42), 'http://localhost').searchParams.get('userId'), '7');
  assert.equal(listPath(getResource('roles'), 0, 20, {}, 1), '/api/roles');
});

test('contract dates, workload limits, and role escalation rules are validated', () => {
  const contract = { contractType: 'FULL_TIME', weeklyDays: '5', weeklyHours: '40', validFrom: '2026-10-01', validTo: '2026-10-31', status: 'ACTIVE' };
  assert.equal(editSchemas.contracts.safeParse(contract).success, true);
  assert.equal(editSchemas.contracts.safeParse({ ...contract, validTo: '2026-09-30' }).success, false);
  assert.equal(editSchemas.contracts.safeParse({ ...contract, weeklyDays: '8' }).success, false);
  assert.equal(editSchemas.contracts.safeParse({ ...contract, weeklyHours: '169' }).success, false);
  assert.equal(editSchemas.roles.safeParse({ name: 'Custom', description: '', managementLevel: '10', maxAssignableRoleLevel: '20', permissions: ['USER_VIEW'] }).success, false);
  assert.equal(editSchemas.roles.safeParse({ name: 'Custom', description: '', managementLevel: '10', maxAssignableRoleLevel: '0', permissions: ['UNRECOGNIZED'] }).success, false);
});

test('built-in roles, audit logs, and cancelled shifts cannot use generic editing', () => {
  assert.equal(canEdit(getResource('roles'), { id: 1, systemManaged: true }), false);
  assert.equal(canEdit(getResource('roles'), { id: 4, systemManaged: false }), true);
  assert.equal(canEdit(getResource('audit-logs'), { id: 1 }), false);
  assert.equal(canEdit(getResource('shifts'), { id: 1, status: 'CANCELLED' }), false);
});

test('patches contain changed editable fields and numeric controls become numbers', () => {
  const resource = getResource('shifts');
  const row = { id: 3, shiftTypeId: 7, date: '2026-10-08', requiredWorkers: 2, note: null, status: 'DRAFT' };
  const parsed = editSchemas.shifts.parse({ ...row, shiftTypeId: '7', requiredWorkers: '3', note: '' });
  assert.deepEqual(buildUpdate(resource, row, parsed), { requiredWorkers: 3 });
  assert.equal('status' in parsed, false);
  assert.deepEqual(buildUpdate(resource, row, { ...parsed, requiredWorkers: 2 }), {});
  assert.equal(resources.length, 9);
});

test('API transport works with any request authenticator and retains backend field errors', async () => {
  const originalFetch = globalThis.fetch;
  const seen: { headers?: Headers; body?: string } = {};
  try {
    globalThis.fetch = async (_input, init) => {
      seen.headers = new Headers(init?.headers);
      seen.body = String(init?.body);
      return new Response(JSON.stringify({ message: 'Validation failed', errorCode: 'VALIDATION_ERROR', validationErrors: { name: 'Required' } }), { status: 400 });
    };
    const api = new ApiClient('', { authorizeRequest: async headers => { headers.set('Authorization', 'Bearer adapter-token'); } });
    await assert.rejects(api.patch('/api/departments/1', { name: '' }), error => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.deepEqual(error.validationErrors, { name: 'Required' });
      return true;
    });
    assert.equal(seen.headers?.get('Authorization'), 'Bearer adapter-token');
    assert.equal(seen.headers?.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(seen.body!), { name: '' });
  } finally { globalThis.fetch = originalFetch; }
});

test('backend conflicts with a null validation map remain usable API errors', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({
      message: 'Department already exists', errorCode: 'DUPLICATE_ENTITY', validationErrors: null,
    }), { status: 409 });
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await assert.rejects(api.patch('/api/departments/1', { name: 'Logistics' }), error => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 409);
      assert.deepEqual(error.validationErrors, {});
      return true;
    });
  } finally { globalThis.fetch = originalFetch; }
});
