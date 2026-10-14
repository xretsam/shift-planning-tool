import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { allPages } from '../../../shared/api/pagination.ts';
import { resourcePage, type ResourceListRequest } from '../../../shared/api/resourceApi.ts';
import { resourceKeys, accessVersion, retryApiQuery, listQuery, type QueryScope } from '../../../app/api/resourceQueries.ts';
import { canViewNotifications } from '../../notifications/model/notifications.ts';
import { canLoadPersonalOverview, canLoadManagementOverview, canLoadOverviewStaffing, managementDepartment, overviewRefreshInterval, type OverviewWindow } from '../model/overview.ts';
import { translate } from '../../../shared/i18n/i18n.ts';

const refresh = { refetchInterval: overviewRefreshInterval, refetchIntervalInBackground: false, refetchOnWindowFocus: true };
function rangeQuery<K extends 'shifts' | 'shift-assignments'>(api: ApiClient, scope: QueryScope, resource: K, request: ResourceListRequest<K>, kind: string, allowed: boolean) {
  return { queryKey: [...resourceKeys.resource(scope, resource), accessVersion(scope.user), 'overview', kind, request],
    enabled: allowed, retry: retryApiQuery, ...refresh,
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      if (!allowed) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      return allPages((page, size, pageSignal) => resourcePage(api, resource, { ...request, page, size }, pageSignal), signal);
    } };
}
export function personalOverviewQuery(api: ApiClient, scope: QueryScope, window: OverviewWindow) {
  return rangeQuery(api, scope, 'shift-assignments', { assignedUserId: scope.user.id ?? 0, status: 'ASSIGNED', dateFrom: window.dateFrom, dateTo: window.dateTo,
    sort: ['shift.date,asc', 'shift.startTime,asc', 'id,asc'] }, 'personal', canLoadPersonalOverview(scope.user));
}
export function managementOverviewQuery(api: ApiClient, scope: QueryScope, window: OverviewWindow) {
  return rangeQuery(api, scope, 'shifts', { departmentId: managementDepartment(scope.user), dateFrom: window.dateFrom, dateTo: window.dateTo,
    sort: ['date,asc', 'startTime,asc', 'id,asc'] }, 'planning', canLoadManagementOverview(scope.user));
}
export function overviewStaffingQuery(api: ApiClient, scope: QueryScope, window: OverviewWindow) {
  return rangeQuery(api, scope, 'shift-assignments', { departmentId: managementDepartment(scope.user), status: 'ASSIGNED', dateFrom: window.dateFrom, dateTo: window.dateTo,
    sort: ['id,asc'] }, 'staffing', canLoadOverviewStaffing(scope.user));
}
export function overviewNotificationsQuery(api: ApiClient, scope: QueryScope) {
  const options = listQuery(api, scope, 'notifications', { userId: scope.user.id ?? 0, page: 0, size: 3, sort: ['createdAt,desc', 'id,desc'] });
  return { ...options, ...refresh, enabled: canViewNotifications(scope.user), queryFn: (context: { signal: AbortSignal }) => {
    if (!canViewNotifications(scope.user)) throw new ApiError(translate('notifications.ownOnly'), 403, 'ACCESS_DENIED');
    return options.queryFn(context);
  } };
}
