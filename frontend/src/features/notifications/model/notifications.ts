import type { components } from '../../../shared/api/generated/schema';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { listState } from '../../../shared/api/listState.ts';
import { hasPermission } from '../../../app/session/authorization.ts';
import { canViewDepartment, type Actor, type Assignment, type Shift } from '../../shift-planning/model/planning.ts';
import { paths } from '../../../app/router/paths.ts';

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

export { formatServerTimestamp as notificationTimestamp } from '../../../shared/i18n/serverTime.ts';
