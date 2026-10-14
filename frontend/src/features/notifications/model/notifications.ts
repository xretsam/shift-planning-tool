import type { components } from '../../../shared/api/generated/schema';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { listState } from '../../../shared/api/listState.ts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { canViewDepartment, type Actor, type Assignment, type Shift } from '../../shift-planning/model/planning.ts';
import { paths } from '../../../app/router/paths.ts';
import { formatSchedulingDateTime } from '../../../shared/i18n/scheduling.ts';
import { translate } from '../../../shared/i18n/i18n.ts';

export type Notification = components['schemas']['NotificationResponse'];
export const notificationRefreshInterval = 60_000;
export function canViewNotifications(actor: Actor | undefined) {
  return actor?.active === true && Number.isSafeInteger(actor.id) && actor.id! > 0;
}
export function canViewOwnNotification(actor: Actor | undefined, record: Notification) {
  return canViewNotifications(actor) && Number.isSafeInteger(record.id) && record.id! > 0 && record.recipientUserId === actor?.id;
}
export function canMarkNotificationRead(actor: Actor | undefined, record: Notification) {
  return canViewOwnNotification(actor, record) && record.read === false;
}
export function notificationListRequest(params: URLSearchParams, userId: number): ResourceListRequest<'notifications'> {
  return { ...listState(params), userId, sort: ['createdAt,desc', 'id,desc'] };
}
export function canLoadNotificationTarget(actor: Actor | undefined, record: Notification) {
  return canViewOwnNotification(actor, record) && hasPermission(actor, 'SHIFT_VIEW') && Number.isSafeInteger(record.relatedEntityId) && record.relatedEntityId! > 0
    && (record.relatedEntityType === 'SHIFT' || record.relatedEntityType === 'SHIFT_ASSIGNMENT');
}
/** Never assume that a referenced assignment belongs to the notification recipient. */
export function notificationTargetPath(actor: Actor | undefined, notification: Notification, record: Shift | Assignment): string | undefined {
  if (!canLoadNotificationTarget(actor, notification) || record.id !== notification.relatedEntityId) return undefined;
  if (notification.relatedEntityType === 'SHIFT') return Number.isSafeInteger(record.departmentId) && record.departmentId! > 0 && canViewDepartment(actor, record.departmentId) ? paths.shiftDetail(record.id!) : undefined;
  const assignment = record as Assignment;
  if (assignment.assignedUserId === actor?.id) return paths.myAssignmentDetail(assignment.id!);
  return Number.isSafeInteger(assignment.departmentId) && assignment.departmentId! > 0 && Number.isSafeInteger(assignment.shiftId) && assignment.shiftId! > 0
    && canViewDepartment(actor, assignment.departmentId) ? paths.shiftDetail(assignment.shiftId!) : undefined;
}
export function unreadOnPage(records: Notification[]) { return records.filter(record => record.read === false).length; }

/** Notification LocalDateTime fields have no offset. Preserve server wall time, never infer the browser's zone. */
export function notificationTimestamp(value: string | undefined, locale = 'en') {
  if (!value) return translate('common.emptyValue');
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return formatSchedulingDateTime(value, locale);
  const match = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?$/.exec(value);
  if (!match) return value;
  const date = new Date(`${value}Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) return value;
  const formatted = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' }).format(date);
  return translate('notifications.serverTimestamp', { value: formatted });
}
