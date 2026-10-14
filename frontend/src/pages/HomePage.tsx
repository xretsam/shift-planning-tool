import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../app/router/paths';
import { canAccessFeature, canManagePlanning } from '../app/router/featureAccess';
import { PageHeader } from '../shared/components/layout/PageHeader';
import { Button } from '../shared/components/ui/Button';
import { Badge } from '../shared/components/ui/Badge';
import { Icon } from '../shared/components/ui/Icon';
import { useOverview } from '../features/overview/api/useOverview';
import { OverviewShortcuts } from '../features/overview/components/OverviewShortcuts';
import { OverviewGuide, OverviewGettingStarted } from '../features/overview/components/OverviewGuide';
import { NextAssignment, UpcomingAssignments, RecentNotifications, PlanningOverview } from '../features/overview/components/OverviewSummaries';
import '../features/shift-planning/styles.css';
import '../features/overview/styles.css';

export function HomePage() {
  const { t } = useTranslation();
  const data = useOverview();
  const user = data.actor;
  const name = user.fullName || user.givenName;
  const planning = canManagePlanning(user);
  const personal = canAccessFeature(user, 'schedule');
  const entry = planning ? { path: paths.shifts, label: 'overview.exploreShiftPlanning' as const }
    : personal ? { path: paths.schedule, label: 'overview.exploreMySchedule' as const }
      : { path: paths.profile, label: 'account.title' as const };
  const [guideOpen, setGuideOpen] = useState(false);
  return <>
    <PageHeader eyebrow={t('common.teamWorkspace')} title={t('overview.yourPlanningWorkspace')}
      description={t('overview.aHomeForYourPeopleTheirShiftsAndThe')}
      actions={<><Button variant="secondary" loading={data.refreshing} onClick={data.refresh}>{t('admin.refresh')}</Button>
        <Button variant="secondary" onClick={() => setGuideOpen(true)}><Icon name="info" size={18} />{t('overview.workspaceGuide')}</Button></>} />
    <section className="welcome-panel overview-welcome">
      <div className="welcome-panel__copy">
        <Badge tone="success">{t('overview.workspaceReady')}</Badge>
        <h2>{name ? t('overview.welcomeUser', { name }) : t('overview.welcomeFallback')}</h2>
        <p>{t('overview.keepYourTeamConnectedThroughASharedPlanYour')}</p>
        <Link to={entry.path} className="button button--primary button--md">{t(entry.label)}<Icon name="arrow" size={18} /></Link>
      </div>
      {personal ? <NextAssignment data={data} /> : <RecentNotifications data={data} />}
    </section>
    {planning && <PlanningOverview data={data} />}
    {personal && <section className="overview-summary-grid" aria-label={t('overview.personalSummary')}>
      <UpcomingAssignments data={data} /><RecentNotifications data={data} />
    </section>}
    <p className="overview-refresh-hint">{t('overview.refreshHint')}</p>
    <OverviewShortcuts actor={user} />
    <OverviewGettingStarted actor={user} />
    <OverviewGuide actor={user} open={guideOpen} onClose={() => setGuideOpen(false)} />
  </>;
}
