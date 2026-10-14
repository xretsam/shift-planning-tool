import { useQuery } from '@tanstack/react-query';
import { useQueryScope, useResourceMutation } from '../../../app/api/useResourceQueries';
import { canMarkNotificationRead, notificationListRequest, type Notification } from '../model/notifications';
import { markNotificationRead } from './notificationsApi';
import { notificationListQuery } from './notificationQueries';

export function useNotifications(params: URLSearchParams) {
  const { scope, enabled, api } = useQueryScope();
  const request = notificationListRequest(params, scope.user.id ?? 0);
  const options = notificationListQuery(api, scope, params);
  const query = useQuery({ ...options, enabled: enabled && options.enabled });
  return { ...query, request };
}
export function useMarkNotificationRead() {
  return useResourceMutation<Notification, Notification>('notifications', {
    canMutate: canMarkNotificationRead, mutationFn: (api, record, actor) => markNotificationRead(api, actor.id!, record),
  });
}
