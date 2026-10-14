import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient } from '@tanstack/react-query';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { notificationListQuery } from '../src/features/notifications/api/notificationQueries.ts';
import { markNotificationRead } from '../src/features/notifications/api/notificationsApi.ts';
import { canViewNotifications, canViewOwnNotification, canMarkNotificationRead, canLoadNotificationTarget, notificationListRequest, notificationTargetPath, notificationTimestamp, unreadOnPage, type Notification } from '../src/features/notifications/model/notifications.ts';
import { resourceKeys, currentAccountKey, invalidateResourceChange, isCurrentMutation } from '../src/app/api/resourceQueries.ts';
import { cacheSessionGeneration, advanceCacheSession } from '../src/app/session/cacheSession.ts';
import type { Actor, Assignment, Shift } from '../src/features/shift-planning/model/planning';

const actor: Actor = { id: 8, active: true, departmentId: 2, permissions: ['SHIFT_VIEW'], maxAssignableRoleLevel: 0 };
const record: Notification = { id: 5, recipientUserId: 8, type: 'SHIFT_ASSIGNED', relatedEntityType: 'SHIFT_ASSIGNMENT', relatedEntityId: 3, read: false, createdAt: '2026-10-14T12:30:00' };
const assignment: Assignment = { id: 3, assignedUserId: 8, shiftId: 4, departmentId: 2, status: 'ASSIGNED', timeZone: 'UTC' };
const shift: Shift = { id: 3, departmentId: 2, timeZone: 'UTC' };

test('active accounts can read their own inbox without a shift grant; admin grants do not broaden the personal scope', () => {
  assert.equal(canViewNotifications({ ...actor, permissions: [] }), true);
  assert.equal(canViewNotifications({ ...actor, active: false }), false);
  assert.equal(canViewNotifications({ ...actor, id: undefined }), false);
  assert.equal(canViewOwnNotification(actor, record), true);
  const admin: Actor = { ...actor, permissions: ['SYSTEM_ADMIN', 'SHIFT_VIEW', 'SHIFT_VIEW_ALL'] };
  assert.equal(canViewOwnNotification(admin, { ...record, recipientUserId: 9 }), false);
  assert.equal(canMarkNotificationRead(admin, { ...record, recipientUserId: 9 }), false);
  assert.equal(canMarkNotificationRead(actor, record), true);
  assert.equal(canMarkNotificationRead(actor, { ...record, read: true }), false);
  assert.equal(canMarkNotificationRead(actor, { ...record, read: undefined }), false);
  assert.equal(canViewOwnNotification(actor, { ...record, id: -1 }), false);
});

test('paging forces the current recipient, keeps false/true read state local, and polls only foreground inboxes', async () => {
  const request = notificationListRequest(new URLSearchParams('userId=99&read=false&page=2&size=10'), 8);
  assert.equal(request.userId, 8); assert.equal(request.page, 2); assert.equal(request.size, 10); assert.equal('read' in request, false);
  const api = new ApiClient('', { authorizeRequest: async () => {} }); const scope = { mode: 'stub', subject: 'dev-alice', user: actor };
  const options = notificationListQuery(api, scope, new URLSearchParams('userId=99'));
  assert.equal(options.enabled, true); assert.equal(options.refetchInterval, 60_000); assert.equal(options.refetchIntervalInBackground, false); assert.equal(options.refetchOnWindowFocus, true);
  const disabled = notificationListQuery(api, { ...scope, user: { ...actor, id: 0 } }, new URLSearchParams());
  assert.equal(disabled.enabled, false);
  assert.throws(() => disabled.queryFn({ signal: new AbortController().signal }), error => error instanceof ApiError && error.status === 403);
  const original = globalThis.fetch;
  try {
    let path = ''; globalThis.fetch = async input => { path = String(input); return new Response(JSON.stringify({ content: [record], page: 0, size: 20, totalPages: 1, totalElements: 1 })); };
    await options.queryFn({ signal: new AbortController().signal });
    assert.equal(new URL(path, 'http://localhost').searchParams.get('userId'), '8');
    assert.equal(new URL(path, 'http://localhost').searchParams.has('read'), false);
  } finally { globalThis.fetch = original; }
  assert.equal(unreadOnPage([record, { ...record, id: 6, read: true }, { ...record, id: 7, read: undefined }]), 1);
});

test('related targets use real ownership and department scope rather than assuming assignment ownership', () => {
  assert.equal(canLoadNotificationTarget(actor, record), true);
  assert.equal(notificationTargetPath(actor, record, assignment), '/my-schedule/assignments/3');
  assert.equal(notificationTargetPath(actor, record, { ...assignment, departmentId: 3 }), '/my-schedule/assignments/3');
  assert.equal(notificationTargetPath(actor, record, { ...assignment, assignedUserId: 9 }), '/shifts/4');
  assert.equal(notificationTargetPath(actor, record, { ...assignment, assignedUserId: 9, departmentId: 3 }), undefined);
  assert.equal(notificationTargetPath(actor, record, { ...assignment, id: 99 }), undefined);
  assert.equal(canLoadNotificationTarget({ ...actor, permissions: [] }, record), false);
  assert.equal(canLoadNotificationTarget(actor, { ...record, relatedEntityId: 0 }), false);
  assert.equal(canLoadNotificationTarget(actor, { ...record, relatedEntityType: undefined }), false);
  const shiftNotification: Notification = { ...record, relatedEntityType: 'SHIFT' };
  assert.equal(notificationTargetPath(actor, shiftNotification, shift), '/shifts/3');
  assert.equal(notificationTargetPath(actor, shiftNotification, { ...shift, departmentId: 3 }), undefined);
  assert.equal(notificationTargetPath({ ...actor, permissions: ['SHIFT_VIEW', 'SHIFT_VIEW_ALL'] }, shiftNotification, { ...shift, departmentId: 3 }), '/shifts/3');
  assert.equal(notificationTargetPath(actor, { ...shiftNotification, recipientUserId: 9 }, shift), undefined);
});

test('timestamps preserve offset-free server wall time and format explicit offsets in UTC', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles'; const west = notificationTimestamp('2026-10-14T12:30:00.123456');
    process.env.TZ = 'Asia/Almaty'; const east = notificationTimestamp('2026-10-14T12:30:00.123456');
    assert.equal(west, east); assert.match(east, /12:30\s?PM/); assert.match(east, /server time/);
    assert.match(notificationTimestamp('2026-10-14T12:30:00+05:00'), /7:30/);
    assert.match(notificationTimestamp('2026-10-14T12:30:00Z'), /UTC/);
    assert.equal(notificationTimestamp('2026-02-30T12:30:00'), '2026-02-30T12:30:00');
    assert.equal(notificationTimestamp('invalid'), 'invalid'); assert.equal(notificationTimestamp(undefined), '—');
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
});

test('mark-as-read uses bodyless POST and rejects other recipients before any request', async () => {
  const original = globalThis.fetch; const calls: { path: string; method?: string; body?: unknown }[] = [];
  try {
    globalThis.fetch = async (input, init) => { calls.push({ path: String(input), method: init?.method, body: init?.body }); return new Response(JSON.stringify({ ...record, read: true })); };
    const api = new ApiClient('', { authorizeRequest: async () => {} });
    assert.equal((await markNotificationRead(api, 8, record)).read, true);
    assert.deepEqual(calls, [{ path: '/api/notifications/5/read', method: 'POST', body: undefined }]);
    assert.throws(() => markNotificationRead(api, 9, record), /notifications.ownOnly/);
    assert.throws(() => markNotificationRead(api, 0, record), /notifications.ownOnly/);
    assert.equal(calls.length, 1);
    globalThis.fetch = async () => new Response(JSON.stringify({ errorCode: 'ACCESS_DENIED', message: 'Denied' }), { status: 403 });
    await assert.rejects(markNotificationRead(api, 8, record), error => error instanceof ApiError && error.status === 403);
  } finally { globalThis.fetch = original; }
});

test('read state invalidates only the current inbox and admin viewer while identity changes suppress stale results', async () => {
  const client = new QueryClient(); const scope = { mode: 'stub', subject: 'dev-alice', user: actor };
  const key = resourceKeys.list(scope, 'notifications', notificationListRequest(new URLSearchParams(), 8));
  const other = resourceKeys.list({ ...scope, subject: 'another' }, 'notifications', { userId: 9 });
  client.setQueryData(key, []); client.setQueryData(other, []); client.setQueryData(['admin-data', 'notifications'], []);
  client.setQueryData(currentAccountKey(scope), actor); const generation = cacheSessionGeneration(client);
  await invalidateResourceChange(client, scope, 'notifications');
  assert.equal(client.getQueryState(key)?.isInvalidated, true); assert.equal(client.getQueryState(other)?.isInvalidated, false);
  assert.equal(client.getQueryState(['admin-data', 'notifications'])?.isInvalidated, true);
  advanceCacheSession(client); assert.equal(isCurrentMutation(client, scope, generation), false);
});
