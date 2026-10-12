import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { departmentSchema, canManageDepartments, departmentListRequest, departmentListParams, departmentErrorMessage } from '../src/features/departments/model/departments.ts';
import { saveDepartment, deleteDepartment } from '../src/features/departments/api/departmentsApi.ts';
import { validationMessage } from '../src/shared/i18n/messages.ts';

test('department names are trimmed and limited before writes; blank and oversized names are rejected', () => {
  assert.deepEqual(departmentSchema.parse({ name: '  Operations & Logistics  ' }), { name: 'Operations & Logistics' });
  for (const name of ['', '   ', 'a'.repeat(101)]) {
    const parsed = departmentSchema.safeParse({ name });
    assert.equal(parsed.success, false);
    if (!parsed.success) assert.match(validationMessage(parsed.error.issues[0].message), /department name|100 characters/);
  }
  assert.equal(departmentSchema.safeParse({ name: 'a'.repeat(100) }).success, true);
});

test('department management uses backend permissions and requires an active readable account', () => {
  const user = { active: true, permissions: ['DEPARTMENT_VIEW', 'DEPARTMENT_EDIT'] as const, maxAssignableRoleLevel: 0 };
  assert.equal(canManageDepartments({ ...user, permissions: [...user.permissions] }), true);
  assert.equal(canManageDepartments({ ...user, permissions: ['DEPARTMENT_VIEW'] }), false);
  assert.equal(canManageDepartments({ ...user, permissions: [], roles: ['SYSTEM_ADMIN'] }), false);
  assert.equal(canManageDepartments({ ...user, permissions: ['DEPARTMENT_EDIT'] }), false);
  assert.equal(canManageDepartments({ ...user, permissions: [...user.permissions], active: false }), false);
  assert.equal(canManageDepartments(undefined), false);
});

test('shareable list filters preserve search and page size while invalid pagination falls back safely', () => {
  const request = departmentListRequest(new URLSearchParams('name=%20Operations%20%26%20Support%20&page=2&size=10'));
  assert.deepEqual(request, { name: 'Operations & Support', page: 2, size: 10, sort: ['name,asc', 'id,asc'] });
  assert.deepEqual(departmentListRequest(departmentListParams(request)), request);
  const searched = departmentListParams({ ...request, name: ' Finance ', page: 0 });
  assert.equal(searched.get('name'), 'Finance');
  assert.equal(searched.get('page'), null);
  assert.equal(searched.get('size'), '10');
  assert.equal(departmentListParams({ name: ' ', page: 0, size: 20 }).toString(), '');
  for (const params of ['page=-1&size=101', 'page=NaN&size=0', 'page=1.5&size=5', 'page=Infinity&size=unknown']) {
    const parsed = departmentListRequest(new URLSearchParams(params));
    assert.equal(parsed.page, 0);
    assert.equal(parsed.size, 20);
  }
});

test('department CRUD uses the correct endpoints and normalized payloads, including DELETE 204', async () => {
  const original = globalThis.fetch;
  const calls: { path: string; method?: string; body: unknown }[] = [];
  try {
    globalThis.fetch = async (input, options) => {
      calls.push({ path: String(input), method: options?.method, body: options?.body ? JSON.parse(options.body as string) : undefined });
      return options?.method === 'DELETE' ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({ id: 3, name: 'Operations' }), { status: options?.method === 'POST' ? 201 : 200 });
    };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await saveDepartment(api, { kind: 'create', name: ' Operations ' });
    await saveDepartment(api, { kind: 'rename', id: 3, name: ' Customer Support ' });
    assert.equal(await deleteDepartment(api, 3), undefined);
    assert.deepEqual(calls, [
      { path: '/api/departments', method: 'POST', body: { name: 'Operations' } },
      { path: '/api/departments/3', method: 'PATCH', body: { name: 'Customer Support' } },
      { path: '/api/departments/3', method: 'DELETE', body: undefined },
    ]);
    assert.throws(() => saveDepartment(api, { kind: 'create', name: '  ' }));
    assert.throws(() => saveDepartment(api, { kind: 'rename', id: -1, name: 'Valid' }));
    assert.throws(() => deleteDepartment(api, 0));
    assert.equal(calls.length, 3);
  } finally { globalThis.fetch = original; }
});

test('department conflict, validation, access, and dependency errors survive the API boundary', async () => {
  const original = globalThis.fetch;
  const api = new ApiClient('', { authorizeRequest: async () => {} });
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Name exists', errorCode: 'DUPLICATE_ENTITY' }), { status: 409 });
    await assert.rejects(saveDepartment(api, { kind: 'create', name: 'Operations' }), error => {
      assert(error instanceof ApiError);
      assert.equal(error.status, 409);
      assert.match(departmentErrorMessage(error, 'save'), /already exists/);
      return true;
    });
    globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Validation failed', errorCode: 'VALIDATION_ERROR', validationErrors: { name: 'Backend field explanation' } }), { status: 400 });
    await assert.rejects(saveDepartment(api, { kind: 'rename', id: 3, name: 'Operations' }), error => {
      assert(error instanceof ApiError);
      assert.equal(error.validationErrors.name, 'Backend field explanation');
      return true;
    });
    const dependency = 'Cannot delete department that still has assigned users';
    globalThis.fetch = async () => new Response(JSON.stringify({ message: dependency, errorCode: 'VALIDATION_ERROR' }), { status: 400 });
    await assert.rejects(deleteDepartment(api, 3), error => {
      assert(error instanceof ApiError);
      assert.equal(departmentErrorMessage(error, 'delete'), dependency);
      return true;
    });
    assert.equal(departmentErrorMessage(new ApiError('Forbidden', 403, 'ACCESS_DENIED'), 'save'), 'Access denied');
  } finally { globalThis.fetch = original; }
});
