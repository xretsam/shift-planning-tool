import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { shiftTypeSchema, shiftTypeDefaults, shiftTypeUpdate, shiftTypeWindow, shiftTypeListRequest, shiftTypeError, canViewShiftTypeDepartment, canManageShiftTypes, canManageShiftType, canCreateShiftType, type ShiftType } from '../src/features/shift-types/model/shiftTypes.ts';
import { executeShiftTypeOperation } from '../src/features/shift-types/api/shiftTypesApi.ts';
import type { components } from '../src/shared/api/generated/schema';
import type { Permission } from '../src/app/session/authorization.ts';
import { QueryClient } from '@tanstack/react-query';
import { invalidateResourceChange, resourceKeys } from '../src/app/api/resourceQueries.ts';

const record: ShiftType = { id: 3, departmentId: 2, name: 'Morning', startTime: '08:00:00', durationMinutes: 480, active: true, timeZone: 'UTC' };
function actor(permissions: Permission[], extra: Partial<components['schemas']['UserResponse']> = {}): components['schemas']['UserResponse'] {
  return { id: 7, active: true, departmentId: 2, permissions, maxAssignableRoleLevel: 0, ...extra };
}

test('shift-type validation normalizes text and rejects invalid wall time and duration', () => {
  assert.equal(shiftTypeSchema.parse({ ...shiftTypeDefaults(record), name: '  Morning  ', colorCode: ' steelblue ' }).name, 'Morning');
  for (const fields of [{ name: ' ' }, { name: 'x'.repeat(101) }, { departmentId: 0 }, { durationMinutes: 0 }, { durationMinutes: 1441 }, { durationMinutes: 1.5 }, { startTime: '24:00' }, { startTime: '08:60' }, { startTime: '' }, { colorCode: 'x'.repeat(21) }, { description: 'x'.repeat(256) }]) {
    assert.equal(shiftTypeSchema.safeParse({ ...shiftTypeDefaults(record), ...fields }).success, false, JSON.stringify(fields));
  }
  for (const startTime of ['00:00', '23:59', '08:00:45']) assert.equal(shiftTypeSchema.safeParse({ ...shiftTypeDefaults(record), startTime }).success, true);
  assert.equal(shiftTypeSchema.parse({ ...shiftTypeDefaults(record), durationMinutes: 1440, active: false }).active, false);
});

test('view/edit scopes are independent and base permissions remain required', () => {
  const manager = actor(['SHIFT_VIEW', 'SHIFT_EDIT']);
  assert.equal(canViewShiftTypeDepartment(manager, 2), true); assert.equal(canViewShiftTypeDepartment(manager, 3), false);
  assert.equal(canManageShiftTypes(manager, 2), true); assert.equal(canManageShiftTypes(manager, 3), false);
  assert.equal(canViewShiftTypeDepartment(actor(['SHIFT_VIEW', 'USER_VIEW_ALL']), 3), false);
  assert.equal(canViewShiftTypeDepartment(actor(['SHIFT_VIEW', 'SHIFT_VIEW_ALL']), 3), true);
  assert.equal(canManageShiftTypes(actor(['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_VIEW_ALL']), 3), false);
  const globalEditor = actor(['SHIFT_VIEW', 'SHIFT_EDIT', 'SHIFT_EDIT_ALL']);
  assert.equal(canManageShiftTypes(globalEditor, 3), true); assert.equal(canCreateShiftType(globalEditor, 3), false);
  assert.equal(canCreateShiftType(actor([...globalEditor.permissions, 'SHIFT_VIEW_ALL']), 3), true);
  assert.equal(canManageShiftTypes(actor(['SYSTEM_ADMIN']), 3), false);
  assert.equal(canCreateShiftType(actor(['SHIFT_VIEW', 'SHIFT_EDIT'], { roles: ['SYSTEM_ADMIN'], departmentId: undefined })), false);
  assert.equal(canViewShiftTypeDepartment(actor(['SHIFT_VIEW'], { active: false }), 2), false);
  assert.equal(canManageShiftType(manager, record), true);
  assert.equal(canManageShiftType(manager, { ...record, departmentId: undefined }), false);
  assert.equal(canManageShiftType(manager, { ...record, id: 0 }), false);
});

test('UTC recurring time previews handle overnight, 24-hour and second-precision values', () => {
  assert.deepEqual(shiftTypeWindow('08:00', 480), { endTime: '16:00', nextDay: false });
  assert.deepEqual(shiftTypeWindow('23:30:15', 90), { endTime: '01:00:15', nextDay: true });
  assert.deepEqual(shiftTypeWindow('00:00', 1440), { endTime: '00:00', nextDay: true });
  assert.deepEqual(shiftTypeWindow('23:59', 1), { endTime: '00:00', nextDay: true });
  assert.equal(shiftTypeWindow('invalid', 480), undefined); assert.equal(shiftTypeWindow('08:00', NaN), undefined);
});

test('minimal updates preserve department and status, compare equivalent times, and clear optional text', () => {
  assert.deepEqual(shiftTypeUpdate(record, { ...shiftTypeDefaults(record), startTime: '08:00' }), {});
  assert.deepEqual(shiftTypeUpdate(record, { ...shiftTypeDefaults(record), name: 'Evening', departmentId: 99, active: false }), { name: 'Evening' });
  assert.deepEqual(shiftTypeUpdate({ ...record, description: 'Text', colorCode: '#123456' }, shiftTypeDefaults(record)), { description: '', colorCode: '' });
  const request = shiftTypeListRequest(new URLSearchParams('name=%20Morning%20&departmentId=2&active=false&page=1&size=10'));
  assert.equal(request.name, 'Morning'); assert.equal(request.departmentId, 2); assert.equal(request.active, false); assert.equal(request.page, 1);
});

test('API writes use the correct routes, bodies and 204 response; updates cannot reassign departments', async () => {
  const original = globalThis.fetch;
  const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return init?.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response(JSON.stringify(record)); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    await executeShiftTypeOperation(api, { kind: 'create', values: { ...shiftTypeDefaults(record), active: false } });
    await executeShiftTypeOperation(api, { kind: 'update', record, values: { ...shiftTypeDefaults(record), durationMinutes: 300 } });
    await executeShiftTypeOperation(api, { kind: 'deactivate', record });
    await executeShiftTypeOperation(api, { kind: 'activate', record });
    assert.equal(await executeShiftTypeOperation(api, { kind: 'delete', record }), undefined);
    assert.equal((calls[0].body as { active: boolean }).active, false);
    assert.deepEqual(calls[1], { path: '/api/shift-types/3', method: 'PATCH', body: { durationMinutes: 300 } });
    assert.deepEqual(calls.slice(2).map(call => [call.path, call.method, call.body]), [
      ['/api/shift-types/3/deactivate', 'PATCH', undefined], ['/api/shift-types/3/activate', 'PATCH', undefined], ['/api/shift-types/3', 'DELETE', undefined],
    ]);
    assert.throws(() => executeShiftTypeOperation(api, { kind: 'update', record, values: { ...shiftTypeDefaults(record), departmentId: 9 } }), /access.actionDenied/);
    assert.throws(() => executeShiftTypeOperation(api, { kind: 'update', record, values: shiftTypeDefaults(record) }), /admin.noChanges/);
  } finally { globalThis.fetch = original; }
});

test('duplicate and deletion dependency errors remain useful; type changes invalidate scheduling caches', async () => {
  assert.match(shiftTypeError(new ApiError('Duplicate', 409, 'DUPLICATE_ENTITY')), /already exists in this department/);
  const message = 'Cannot delete shift type that is referenced by existing shifts. Deactivate it instead.';
  assert.equal(shiftTypeError(new ApiError(message, 400, 'VALIDATION_ERROR')), message);
  const client = new QueryClient();
  const scope = { mode: 'stub', subject: 'test', user: actor(['SHIFT_VIEW', 'SHIFT_EDIT']) };
  for (const resource of ['shift-types', 'shifts', 'shift-assignments', 'contracts'] as const) client.setQueryData(resourceKeys.list(scope, resource, {}), []);
  await invalidateResourceChange(client, scope, 'shift-types');
  for (const resource of ['shift-types', 'shifts', 'shift-assignments'] as const) assert.equal(client.getQueryState(resourceKeys.list(scope, resource, {}))?.isInvalidated, true);
  assert.equal(client.getQueryState(resourceKeys.list(scope, 'contracts', {}))?.isInvalidated, false);
});
