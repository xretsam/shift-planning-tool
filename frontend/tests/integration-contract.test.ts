import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { components } from '../src/shared/api/generated/schema';
import { hasPermission, canAssignRole } from '../src/app/session/authorization.ts';
import { formatSchedulingDateTime } from '../src/shared/i18n/scheduling.ts';
import { displayValue } from '../src/shared/i18n/messages.ts';

test('feature access uses backend permissions for custom roles and fails closed', () => {
  const user: components['schemas']['UserResponse'] = {
    active: true, roles: ['CUSTOM_SCHEDULER'],
    permissions: ['SHIFT_ASSIGN', 'ROLE_ASSIGN'], maxAssignableRoleLevel: 20,
  };
  assert.equal(hasPermission(user, 'SHIFT_ASSIGN'), true);
  assert.equal(hasPermission(user, 'USER_EDIT'), false);
  assert.equal(hasPermission({ ...user, active: false }, 'SHIFT_ASSIGN'), false);
  assert.equal(hasPermission(undefined, 'SHIFT_ASSIGN'), false);
  // Neither a familiar role name nor SYSTEM_ADMIN invents missing permissions.
  assert.equal(hasPermission({ ...user, roles: ['SYSTEM_ADMIN'], permissions: ['SYSTEM_ADMIN'] }, 'SHIFT_ASSIGN'), false);
  assert.equal(canAssignRole(user, { managementLevel: 20 }), true);
  assert.equal(canAssignRole(user, { managementLevel: 21 }), false);
  assert.equal(canAssignRole({ ...user, permissions: [] }, { managementLevel: 1 }), false);
  assert.equal(canAssignRole(undefined, { managementLevel: 1 }), false);
  assert.equal(canAssignRole(user, {}), false);
});

test('scheduling instants keep their UTC date across browser timezones and overnight shifts', () => {
  const start = formatSchedulingDateTime('2026-10-11T22:00:00Z', 'en-US');
  const end = formatSchedulingDateTime('2026-10-12T06:00:00Z', 'en-US');
  assert.match(start, /Oct 11, 2026/);
  assert.match(start, /10:00 PM UTC/);
  assert.match(end, /Oct 12, 2026/);
  assert.match(end, /6:00 AM UTC/);
  assert.equal(formatSchedulingDateTime('2026-10-12T03:00:00+05:00', 'en-US'), start);
  assert.equal(formatSchedulingDateTime('2026-10-11T22:00:00'), '2026-10-11T22:00:00');
  assert.equal(formatSchedulingDateTime('2026-10-11'), '2026-10-11');
  assert.equal(formatSchedulingDateTime('bad'), 'bad');
  assert.match(displayValue('2026-10-11T22:00:00Z', 'shiftStartDateTime'), /UTC/);
  assert.equal(displayValue('2026-10-11', 'shiftDate'), '2026-10-11');
  assert.equal(displayValue('22:00:00', 'startTime'), '22:00:00');
});
