import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { routeId, listState, updateListParams } from '../src/shared/api/listState.ts';
import { employeeSchema, employeeDefaults, employeeUpdate, canViewDepartmentMembers, canCreateEmployee, canEditEmployee, canEditEmployeeField, canChangeEmployeeStatus, canChangeEmployeeRole, canViewEmployeeAssignments, employeeListRequest, type Employee } from '../src/features/employees/model/employees.ts';
import { executeEmployeeOperation } from '../src/features/employees/api/employeesApi.ts';
import { contractSchema, contractDefaults, contractUpdate, canManageContracts, contractListRequest, contractError } from '../src/features/contracts/model/contracts.ts';
import { executeContractOperation, activeContract } from '../src/features/contracts/api/contractsApi.ts';
import type { Permission } from '../src/app/session/authorization.ts';

const target: Employee = { id: 8, active: true, departmentId: 2, fullName: 'Ada Example', givenName: 'Ada', familyName: 'Example',
  email: 'ada@example.test', jobTitle: 'Planner', personnelId: 14, preferredLanguage: 'en', roles: ['EMPLOYEE'], permissions: [], maxAssignableRoleLevel: 0 };
function actor(permissions: Permission[], extras: Partial<Employee> = {}): Employee {
  return { ...target, id: 7, permissions, maxAssignableRoleLevel: 10, ...extras };
}

test('employee validation matches backend bounds, trims text, and preserves language and creation status', () => {
  const values = { ...employeeDefaults(target), fullName: '  Ada Example  ', email: ' ada@example.test ', preferredLanguage: 'ru', active: false };
  const parsed = employeeSchema.parse(values);
  assert.equal(parsed.fullName, 'Ada Example'); assert.equal(parsed.email, 'ada@example.test'); assert.equal(parsed.active, false); assert.equal(parsed.preferredLanguage, 'ru');
  for (const invalid of [{ fullName: ' ' }, { email: 'broken' }, { jobTitle: '' }, { departmentId: 0 }, { personnelId: NaN }, { personnelId: 2147483648 }, { givenName: 'a'.repeat(101) }]) {
    assert.equal(employeeSchema.safeParse({ ...values, ...invalid }).success, false, JSON.stringify(invalid));
  }
});

test('employee scope and self-edit fields use backend policies without inventing edit-all grants', () => {
  const manager = actor(['USER_VIEW', 'USER_EDIT', 'USER_CREATE', 'USER_ACTIVATE', 'USER_DEACTIVATE']);
  assert.equal(canViewDepartmentMembers(manager, 2), true); assert.equal(canViewDepartmentMembers(manager, 3), false);
  assert.equal(canViewDepartmentMembers(actor(['USER_VIEW', 'USER_VIEW_ALL']), 3), true);
  assert.equal(canCreateEmployee(manager, 2), true); assert.equal(canCreateEmployee(manager, 3), false);
  assert.equal(canEditEmployee(manager, target), true); assert.equal(canEditEmployee(manager, { ...target, departmentId: 3 }), false);
  assert.equal(canEditEmployee(actor(['USER_VIEW', 'USER_EDIT', 'USER_EDIT_ALL']), { ...target, departmentId: 3 }), false);
  const self = { ...target, id: manager.id };
  for (const field of ['email', 'personnelId', 'departmentId', 'jobTitle']) assert.equal(canEditEmployeeField(manager, self, field), false);
  assert.equal(canEditEmployeeField(manager, self, 'fullName'), true);
  assert.equal(canEditEmployeeField(manager, target, 'departmentId'), false);
  assert.equal(canEditEmployeeField(actor(['USER_VIEW', 'USER_EDIT', 'SYSTEM_ADMIN']), self, 'departmentId'), true);
  assert.equal(canChangeEmployeeStatus(manager, target, false), true);
  assert.equal(canChangeEmployeeStatus(manager, self, false), false);
  assert.equal(canChangeEmployeeStatus(manager, { ...target, departmentId: 3 }, false), false);
  assert.equal(canChangeEmployeeStatus(manager, target, true), false);
});

test('employee PATCH includes changed permitted fields, preserves status, and omits restricted self changes', () => {
  const manager = actor(['USER_VIEW', 'USER_EDIT']);
  const self = { ...target, id: manager.id };
  const values = { ...employeeDefaults(self), email: 'new@example.test', departmentId: 3, personnelId: 15, jobTitle: 'Other', fullName: 'New name', active: false };
  assert.deepEqual(employeeUpdate(manager, self, values), { fullName: 'New name' });
  assert.deepEqual(employeeUpdate(actor(['USER_VIEW', 'USER_EDIT', 'USER_VIEW_ALL']), target, values), { fullName: 'New name', email: 'new@example.test', departmentId: 3, personnelId: 15, jobTitle: 'Other' });
});

test('roles respect assignment limits and membership; assignment lists cannot substitute another employee', () => {
  const manager = actor(['USER_VIEW', 'ROLE_ASSIGN', 'SHIFT_VIEW', 'SHIFT_ASSIGN']);
  const role = { id: 2, name: 'CUSTOM', managementLevel: 10, permissions: ['SYSTEM_ADMIN'] as Permission[] };
  assert.equal(canChangeEmployeeRole(manager, target, role, true), true);
  assert.equal(canChangeEmployeeRole(manager, target, { ...role, managementLevel: 11 }, true), false);
  assert.equal(canChangeEmployeeRole(manager, { ...target, roles: ['CUSTOM'] }, role, true), false);
  assert.equal(canChangeEmployeeRole(manager, { ...target, roles: ['CUSTOM'] }, role, false), true);
  assert.equal(canViewEmployeeAssignments(actor(['SHIFT_VIEW']), target), false);
  assert.equal(canViewEmployeeAssignments(actor(['SHIFT_VIEW'], { id: target.id }), target), true);
  assert.equal(canViewEmployeeAssignments(manager, target), true);
  assert.equal(canViewEmployeeAssignments(manager, { ...target, departmentId: 3 }), false);
  assert.equal(canViewEmployeeAssignments(actor(['SHIFT_VIEW', 'SHIFT_VIEW_ALL']), target), true);
});

test('contracts enforce calendar dates, hour bounds, ownership and distinct edit scope', () => {
  const values = { ...contractDefaults(undefined, target.id), validFrom: '2026-10-01', validTo: '2026-12-31', status: 'ACTIVE' as const };
  assert.equal(contractSchema.safeParse(values).success, true);
  for (const invalid of [{ validTo: '2026-09-30' }, { validFrom: '2026-02-30' }, { weeklyHours: 169 }, { weeklyDays: 8 }, { userId: 0 }]) assert.equal(contractSchema.safeParse({ ...values, ...invalid }).success, false);
  assert.equal(canManageContracts(actor(['USER_VIEW', 'USER_EDIT']), target), true);
  assert.equal(canManageContracts(actor(['USER_VIEW', 'USER_EDIT', 'USER_VIEW_ALL']), { ...target, departmentId: 3 }), false);
  assert.equal(canManageContracts(actor(['USER_VIEW', 'USER_EDIT', 'USER_EDIT_ALL']), { ...target, departmentId: 3 }), true);
  assert.equal(canManageContracts(actor(['USER_VIEW', 'USER_EDIT']), { id: target.id, active: true, permissions: [], maxAssignableRoleLevel: 0 }), false);
  assert.equal(canManageContracts(actor(['USER_EDIT']), target), false);
  assert.equal(canManageContracts(actor(['USER_VIEW', 'USER_EDIT'], { departmentId: undefined }), target), false);
  assert.deepEqual(contractUpdate({ ...values, id: 1 }, { ...values, weeklyHours: 20, userId: 99 }), { weeklyHours: 20 });
  assert.equal(contractError(new ApiError('User already has an overlapping active contract', 400, 'VALIDATION_ERROR')), 'User already has an overlapping active contract');
});

test('URL filters retain false and zero, fixed department/user scopes, and independent nested pagination', () => {
  assert.deepEqual(listState(new URLSearchParams('page=-1&size=101')), { page: 0, size: 20 });
  for (const value of ['', '-1', '0', 'NaN', '1.5', '1e2']) assert.equal(routeId(value), undefined);
  const employee = employeeListRequest(new URLSearchParams('personnelId=0&active=false&departmentId=99&email=a%40b.test'), 2);
  assert.equal(employee.personnelId, 0); assert.equal(employee.active, false); assert.equal(employee.departmentId, 2);
  const params = new URLSearchParams('contracts.page=2&contracts.status=ACTIVE&assignments.page=3&departmentId=2');
  const contracts = contractListRequest(params, 8, 'contracts.'); assert.equal(contracts.userId, 8); assert.equal(contracts.page, 2); assert.equal(contracts.status, 'ACTIVE');
  const next = updateListParams(params, { page: 0, size: 10 }, 'contracts.');
  assert.equal(next.has('contracts.page'), false); assert.equal(next.get('assignments.page'), '3'); assert.equal(next.get('departmentId'), '2');
});

test('employee API creation, updates, lifecycle and role operations use typed, minimal requests', async () => {
  const original = globalThis.fetch;
  const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return String(input).includes('/roles/') ? new Response(null, { status: 204 }) : new Response(JSON.stringify(target)); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    const admin = actor(['USER_VIEW', 'USER_EDIT', 'SYSTEM_ADMIN']);
    await executeEmployeeOperation(api, { kind: 'create', values: { ...employeeDefaults(target), active: false } }, admin);
    await executeEmployeeOperation(api, { kind: 'update', employee: target, values: { ...employeeDefaults(target), fullName: 'Changed' } }, admin);
    await executeEmployeeOperation(api, { kind: 'deactivate', employee: target }, admin);
    await executeEmployeeOperation(api, { kind: 'activate', employee: target }, admin);
    await executeEmployeeOperation(api, { kind: 'assignRole', employee: target, role: { id: 3 } }, admin);
    await executeEmployeeOperation(api, { kind: 'removeRole', employee: target, role: { id: 3 } }, admin);
    assert.equal((calls[0].body as { active: boolean }).active, false);
    assert.deepEqual(calls[1], { path: '/api/users/8', method: 'PATCH', body: { fullName: 'Changed' } });
    assert.deepEqual(calls.slice(2).map(call => [call.path, call.method, call.body]), [
      ['/api/users/8/deactivate', 'PATCH', undefined], ['/api/users/8/activate', 'PATCH', undefined], ['/api/users/8/roles/3', 'POST', undefined], ['/api/users/8/roles/3', 'DELETE', undefined],
    ]);
    assert.throws(() => executeEmployeeOperation(api, { kind: 'update', employee: target, values: employeeDefaults(target) }, admin), /admin.noChanges/);
  } finally { globalThis.fetch = original; }
});

test('contract writes omit employee reassignment and active lookup treats only entity-not-found as empty', async () => {
  const original = globalThis.fetch;
  const values = { ...contractDefaults(undefined, 8), validFrom: '2026-10-01', validTo: '2026-12-31' };
  const contract = { ...values, id: 4 };
  const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return init?.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response(JSON.stringify(contract)); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await executeContractOperation(api, { kind: 'create', values, employee: target });
    await executeContractOperation(api, { kind: 'update', contract, employee: target, values: { ...values, weeklyHours: 20 } });
    assert.equal(await executeContractOperation(api, { kind: 'delete', contract, employee: target }), undefined);
    assert.deepEqual(calls[1], { path: '/api/contracts/4', method: 'PATCH', body: { weeklyHours: 20 } });
    assert.throws(() => executeContractOperation(api, { kind: 'update', contract, employee: target, values: { ...values, userId: 9 } }), /access.actionDenied/);
    globalThis.fetch = async () => new Response(JSON.stringify({ errorCode: 'ENTITY_NOT_FOUND', message: 'No active contract' }), { status: 404 });
    assert.equal(await activeContract(api, 8, '2026-10-12'), null);
    for (const status of [403, 500]) {
      globalThis.fetch = async () => new Response(JSON.stringify({ errorCode: 'ACCESS_DENIED' }), { status });
      await assert.rejects(activeContract(api, 8, '2026-10-12'), ApiError);
    }
    await assert.rejects(activeContract(api, 8, '2026-02-30'));
  } finally { globalThis.fetch = original; }
});
