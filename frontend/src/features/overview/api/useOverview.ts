import { useQuery } from '@tanstack/react-query';
import { useQueryScope } from '../../../app/api/useResourceQueries';
import { usePlanningClock } from '../../shift-planning/components/usePlanningClock';
import { overviewWindow } from '../model/overview';
import { personalOverviewQuery, managementOverviewQuery, overviewStaffingQuery, overviewNotificationsQuery } from './overviewQueries';

export function useOverview() {
  const { scope, enabled, api } = useQueryScope();
  const now = usePlanningClock();
  const window = overviewWindow(now);
  const personalOptions = personalOverviewQuery(api, scope, window);
  const managementOptions = managementOverviewQuery(api, scope, window);
  const staffingOptions = overviewStaffingQuery(api, scope, window);
  const notificationOptions = overviewNotificationsQuery(api, scope);
  const personal = useQuery({ ...personalOptions, enabled: enabled && personalOptions.enabled });
  const management = useQuery({ ...managementOptions, enabled: enabled && managementOptions.enabled });
  const staffing = useQuery({ ...staffingOptions, enabled: enabled && staffingOptions.enabled });
  const notifications = useQuery({ ...notificationOptions, enabled: enabled && notificationOptions.enabled });
  const refresh = () => {
    if (!enabled) return;
    void Promise.allSettled([
      ...(personalOptions.enabled ? [personal.refetch()] : []), ...(managementOptions.enabled ? [management.refetch()] : []),
      ...(staffingOptions.enabled ? [staffing.refetch()] : []), ...(notificationOptions.enabled ? [notifications.refetch()] : []),
    ]);
  };
  return { now, window, actor: scope.user, personal, management, staffing, notifications, refresh,
    refreshing: personal.isFetching || management.isFetching || staffing.isFetching || notifications.isFetching };
}
export type OverviewData = ReturnType<typeof useOverview>;
