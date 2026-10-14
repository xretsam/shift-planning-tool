import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { paths } from '../../../app/router/paths';
import { Card } from '../../../shared/components/ui/Card';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { Alert } from '../../../shared/components/ui/Alert';
import { displayValue, errorMessage } from '../../../shared/i18n/messages';
import { formatServerTimestamp } from '../../../shared/i18n/serverTime';
import { AssignmentTiming } from '../../employee-workspace/components/AssignmentSummary';
import { ShiftStatus, ShiftTiming } from '../../shift-planning/components/ShiftSummary';
import { canViewOwnNotification, unreadOnPage } from '../../notifications/model/notifications';
import { globalShiftTypeView } from '../../shift-types/model/shiftTypes';
import { canLoadPersonalOverview, canLoadManagementOverview, canLoadOverviewStaffing, personalUpcoming, managementUpcoming, managementSummary, overviewPlanningPath } from '../model/overview';
import type { OverviewData } from '../api/useOverview';

function SummaryFeedback({ query }: { query: { isPending: boolean; isError: boolean; error: unknown; refetch: () => Promise<unknown> } }) {
  const { t } = useTranslation();
  if (query.isPending) return <p className="overview-muted" role="status">{t('common.loadingRecords')}</p>;
  if (query.isError) return <div className="overview-query-error"><Alert tone="error">{errorMessage(query.error)}</Alert><Button size="sm" variant="secondary" onClick={() => { void query.refetch(); }}>{t('common.retry')}</Button></div>;
  return null;
}
export function NextAssignment({ data }: { data: OverviewData }) {
  const { t } = useTranslation();
  const allowed = canLoadPersonalOverview(data.actor);
  const next = personalUpcoming(data.actor, data.personal.data ?? [], data.window, data.now)[0];
  return <Card className="overview-next" aria-labelledby="overview-next-title">
    <p className="eyebrow">{t('overview.nextSevenDays')}</p><h3 id="overview-next-title">{t('overview.nextAssignment')}</h3>
    {!allowed ? <Alert>{t('overview.departmentMissing')}</Alert> : <><SummaryFeedback query={data.personal} />
      {data.personal.isSuccess && (next ? <div className="overview-next__details">
        <Badge tone="success">{t(Date.parse(next.shiftStartDateTime!) <= data.now ? 'overview.inProgress' : 'overview.upcoming')}</Badge>
        <Link className="resource-link" to={paths.myAssignmentDetail(next.id!)}>{next.shiftTypeName ?? t('overview.assignmentNumber', { id: next.id })}</Link>
        <p className="overview-muted">{displayValue(next.departmentName)}</p><AssignmentTiming record={next} />
        <Link className="overview-text-link" to={paths.myAssignmentDetail(next.id!)}>{t('overview.assignmentDetails')}</Link>
      </div> : <p className="overview-muted">{t('overview.noPersonalAssignments')}</p>)}</>}
  </Card>;
}
export function UpcomingAssignments({ data }: { data: OverviewData }) {
  const { t } = useTranslation();
  const rows = personalUpcoming(data.actor, data.personal.data ?? [], data.window, data.now);
  return <Card className="overview-summary" aria-labelledby="overview-personal-title">
    <div className="overview-card-heading"><h2 id="overview-personal-title">{t('overview.yourUpcomingAssignments')}</h2><Link className="overview-text-link" to={paths.schedule}>{t('navigation.mySchedule')}</Link></div>
    {!canLoadPersonalOverview(data.actor) ? <Alert>{t('overview.departmentMissing')}</Alert> : <><SummaryFeedback query={data.personal} />
      {data.personal.isSuccess && <><p className="overview-muted">{t('overview.personalCount', { count: rows.length })}</p>
        {rows.length === 0 ? <p className="overview-empty">{t('overview.noPersonalAssignments')}</p> : <ul className="overview-records">{rows.slice(0, 4).map(row => <li key={row.id}>
          <Link className="resource-link" to={paths.myAssignmentDetail(row.id!)}>{row.shiftTypeName ?? t('overview.assignmentNumber', { id: row.id })}</Link>
          <p className="overview-muted">{displayValue(row.departmentName)}</p><AssignmentTiming record={row} />
        </li>)}</ul>}</>}
    </>}
  </Card>;
}
export function RecentNotifications({ data }: { data: OverviewData }) {
  const { t, i18n } = useTranslation();
  const rows = (data.notifications.data?.content ?? []).filter(row => canViewOwnNotification(data.actor, row)).slice(0, 3);
  return <Card className="overview-summary" aria-labelledby="overview-notifications-title">
    <div className="overview-card-heading"><h2 id="overview-notifications-title">{t('overview.recentNotifications')}</h2><Link className="overview-text-link" to={paths.notifications}>{t('overview.openInbox')}</Link></div>
    <SummaryFeedback query={data.notifications} />
    {data.notifications.isSuccess && (rows.length === 0 ? <p className="overview-empty">{t('notifications.emptyDescription')}</p> : <>
      <p className="overview-muted">{t('overview.unreadShown', { count: unreadOnPage(rows) })}</p>
      <ul className="overview-records">{rows.map(row => <li key={row.id}>
        <div className="overview-notification-heading"><Link className="resource-link" to={paths.notifications}>{row.title}</Link>
          <Badge tone={row.read === false ? 'warning' : 'neutral'}>{t(row.read === false ? 'notifications.unread' : 'notifications.read')}</Badge></div>
        <p className="overview-notification-message">{row.message}</p>
        <p className="overview-muted">{formatServerTimestamp(row.createdAt, i18n.resolvedLanguage)}</p>
      </li>)}</ul>
    </>)}
  </Card>;
}
export function PlanningOverview({ data }: { data: OverviewData }) {
  const { t } = useTranslation();
  const rows = managementUpcoming(data.actor, data.management.data ?? [], data.window, data.now);
  const summary = managementSummary(data.actor, rows, data.staffing.isSuccess ? data.staffing.data : undefined, data.now);
  const staffingAllowed = canLoadOverviewStaffing(data.actor);
  return <section className="overview-section" aria-labelledby="overview-planning-title">
    <div className="section-heading"><h2 id="overview-planning-title">{t('overview.planningSummary')}</h2><span>{t('overview.nextSevenDays')}</span></div>
    <Card className="overview-summary">
      <p className="overview-muted">{t(globalShiftTypeView(data.actor) ? 'overview.allDepartmentsScope' : 'overview.planningScope', { scope: data.actor.departmentName ?? t('overview.currentDepartment') })}</p>
      {!canLoadManagementOverview(data.actor) ? <Alert>{t('overview.departmentMissing')}</Alert> : <><SummaryFeedback query={data.management} />
        {data.management.isSuccess && <>
          <dl className="overview-metrics">
            <div><dt>{t('overview.upcomingShifts')}</dt><dd><Link to={overviewPlanningPath(data.window)}>{summary.upcoming}</Link></dd></div>
            <div><dt>{t('overview.draftsToPublish')}</dt><dd><Link to={overviewPlanningPath(data.window, 'DRAFT')}>{summary.drafts}</Link></dd></div>
            <div><dt>{t('overview.openShifts')}</dt><dd><Link to={overviewPlanningPath(data.window, 'OPEN')}>{summary.open}</Link></dd></div>
            <div><dt>{t('overview.unfilledPlaces')}</dt><dd>{summary.remaining === undefined ? <span className="overview-metric-placeholder">{t(staffingAllowed && data.staffing.isPending ? 'common.loadingRecords' : 'overview.notAvailable')}</span> : summary.remaining}</dd></div>
          </dl>
          {summary.remaining !== undefined && <p className="overview-muted">{t('overview.staffingScope')}</p>}
          {staffingAllowed && data.staffing.isError ? <><p className="overview-muted">{t('overview.staffingFailed')}</p><SummaryFeedback query={data.staffing} /></>
            : !staffingAllowed || (data.staffing.isSuccess && summary.remaining === undefined) ? <p className="overview-muted">{t('overview.partialStaffing')}</p> : null}
          {rows.length === 0 ? <p className="overview-empty">{t('overview.noPlanningShifts')}</p> : <ul className="overview-records overview-shifts">{rows.slice(0, 4).map(row => <li key={row.id}>
            <div className="overview-card-heading"><Link className="resource-link" to={paths.shiftDetail(row.id!)}>{row.shiftTypeName ?? t('admin.shifts')}</Link><ShiftStatus status={row.status} /></div>
            <p className="overview-muted">{displayValue(row.departmentName)}</p><ShiftTiming record={row} />
            {summary.capacity?.find(item => item.shiftId === row.id) && <p className="overview-muted">{t('overview.remainingPlaces', { count: summary.capacity.find(item => item.shiftId === row.id)!.remaining })}</p>}
          </li>)}</ul>}
        </>}
      </>}
    </Card>
  </section>;
}
