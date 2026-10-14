import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { paths } from '../../../app/router/paths';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { ApiError } from '../../../shared/api/ApiClient';
import { displayValue } from '../../../shared/i18n/messages';
import { AssignmentTiming } from '../../employee-workspace/components/AssignmentSummary';
import { ShiftTiming } from '../../shift-planning/components/ShiftSummary';
import { canLoadNotificationTarget, notificationTargetPath, type Notification } from '../model/notifications';

export function NotificationTargetDialog({ notification, onClose }: { notification: Notification; onClose: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const allowed = canLoadNotificationTarget(account.data, notification);
  const isShift = notification.relatedEntityType === 'SHIFT';
  const shift = useResourceDetail('shifts', notification.relatedEntityId ?? 0, allowed && isShift);
  const assignment = useResourceDetail('shift-assignments', notification.relatedEntityId ?? 0, allowed && !isShift);
  const query = isShift ? shift : assignment;
  const path = query.isSuccess ? notificationTargetPath(account.data, notification, query.data) : undefined;
  const status = query.error instanceof ApiError && [403, 404].includes(query.error.status) ? query.error.status : undefined;
  return <Dialog open title={t(isShift ? 'notifications.relatedShift' : 'notifications.relatedAssignment')} onClose={onClose}
    footer={<><Button variant="secondary" onClick={onClose}>{t('common.closeDialog')}</Button>
      {allowed && path && <Link className="button button--primary button--md" to={path}>{t(path.startsWith(`${paths.schedule}/assignments/`) ? 'notifications.openAssignment' : 'workspace.viewShift')}</Link>}</>}>
    <div className="resource-confirmation">
      {!allowed ? <Alert>{t('notifications.targetDenied')}</Alert> : status ? <Alert>{t(status === 404 ? 'notifications.targetMissing' : 'notifications.targetDenied')}</Alert>
        : query.isPending || query.isError ? <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />
          : !path ? <Alert>{t('notifications.targetDenied')}</Alert> : <>
            <h3>{query.data.shiftTypeName}</h3><dl className="resource-details">
              <div><dt>{t('admin.department')}</dt><dd>{displayValue(query.data.departmentName)}</dd></div>
              <div><dt>{t('admin.status')}</dt><dd>{displayValue(query.data.status, 'status')}</dd></div>
              <div><dt>{t('planning.timing')}</dt><dd>{isShift && shift.data ? <ShiftTiming record={shift.data} /> : assignment.data && <AssignmentTiming record={assignment.data} />}</dd></div>
            </dl>
          </>}
    </div>
  </Dialog>;
}
