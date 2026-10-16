import { useTranslation } from 'react-i18next';
import { canAccessFeature, canManagePlanning } from '../app/router/featureAccess';
import { PageHeader } from '../shared/components/layout/PageHeader';
import { Button } from '../shared/components/ui/Button';
import { useOverview } from '../features/overview/api/useOverview';
import { UpcomingAssignments, RecentNotifications, PlanningOverview } from '../features/overview/components/OverviewSummaries';
import '../features/shift-planning/styles.css';
import '../features/overview/styles.css';

export function HomePage() {
  const { t } = useTranslation();
  const data = useOverview();
  const planning = canManagePlanning(data.actor);
  const personal = canAccessFeature(data.actor, 'schedule');
  return <>
    <PageHeader title={t('navigation.overview')} description={personal || planning ? t('overview.nextSevenDays') : undefined}
      actions={<Button variant="secondary" loading={data.refreshing} onClick={data.refresh}>{t('admin.refresh')}</Button>} />
    <div className="overview-content">
      {planning && <PlanningOverview data={data} />}
      <section className={`overview-summary-grid${personal ? '' : ' overview-summary-grid--single'}`} aria-label={t(personal ? 'overview.personalSummary' : 'navigation.notifications')}>
        {personal && <UpcomingAssignments data={data} />}
        <RecentNotifications data={data} />
      </section>
    </div>
  </>;
}
