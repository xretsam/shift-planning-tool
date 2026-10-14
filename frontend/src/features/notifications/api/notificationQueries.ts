import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { listQuery, type QueryScope } from '../../../app/api/resourceQueries.ts';
import { canViewNotifications, notificationListRequest, notificationRefreshInterval } from '../model/notifications.ts';
import { translate } from '../../../shared/i18n/i18n.ts';

export function notificationListQuery(api: ApiClient, scope: QueryScope, params: URLSearchParams) {
  const request = notificationListRequest(params, scope.user.id ?? 0);
  const options = listQuery(api, scope, 'notifications', request);
  return { ...options, enabled: canViewNotifications(scope.user), refetchInterval: notificationRefreshInterval,
    refetchIntervalInBackground: false, refetchOnWindowFocus: true,
    queryFn: (context: { signal: AbortSignal }) => {
      if (!canViewNotifications(scope.user)) throw new ApiError(translate('notifications.ownOnly'), 403, 'ACCESS_DENIED');
      return options.queryFn(context);
    } };
}
