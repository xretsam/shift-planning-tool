import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath } from '../../../shared/api/pagination.ts';
import type { Notification } from '../model/notifications';

export function markNotificationRead(api: ApiClient, userId: number, record: Notification): Promise<Notification> {
  if (!Number.isSafeInteger(userId) || userId < 1 || record.recipientUserId !== userId) throw new Error('notifications.ownOnly');
  return api.post<Notification>(`${recordPath('notifications', record.id!)}/read`);
}
