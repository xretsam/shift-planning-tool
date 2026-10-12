import type { TranslationKey } from '../shared/i18n/i18n';
import { Trans, useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../app/router/paths';
import { canAccessFeature, canManagePlanning, type Feature } from '../app/router/featureAccess';
import { useCurrentUser } from '../app/session/useCurrentUser';
import { hasPermission } from '../app/session/authorization';
import { PageHeader } from '../shared/components/layout/PageHeader';
import { Button } from '../shared/components/ui/Button';
import { Badge } from '../shared/components/ui/Badge';
import { Card } from '../shared/components/ui/Card';
import { Dialog } from '../shared/components/ui/Dialog';
import { Icon, type IconName } from '../shared/components/ui/Icon';

const areas: { title: TranslationKey; description: TranslationKey; path: string; feature: Feature; icon: IconName; label: TranslationKey }[] = [
  { title: "overview.yourOrganization", description: "overview.bringDepartmentsEmployeesAndContractsIntoOnePlace",
    path: paths.departments, feature: 'departments', icon: 'building', label: "overview.exploreDepartments" },
  { title: "overview.aPlanForEveryShift", description: "overview.buildYourTeamSScheduleAndSeeWhereCoverage",
    path: paths.shifts, feature: 'shifts', icon: 'calendar', label: "overview.exploreShiftPlanning" },
  { title: "overview.yourWeekAhead", description: "overview.keepYourOwnAssignmentsAndScheduleCloseAtHand",
    path: paths.schedule, feature: 'schedule', icon: 'user', label: "overview.exploreMySchedule" },
];

const steps = [
  { title: "overview.setUpYourOrganization", description: "overview.defineDepartmentsAndAddThePeopleWhoMakeUp", path: paths.departments, feature: 'departments', permission: 'DEPARTMENT_EDIT' },
  { title: "overview.establishWorkingArrangements", description: "overview.addContractsAndDefineTheShiftTypesYourTeam", path: paths.contracts, feature: 'contracts', permission: 'USER_EDIT' },
  { title: "overview.planAndAssignShifts", description: "overview.createShiftsPublishThePlanAndAssignEligibleEmployees", path: paths.shifts, feature: 'shifts', permission: 'SHIFT_EDIT' },
] as const;

export function HomePage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const planning = canManagePlanning(user);
  const entry = planning ? { path: paths.shifts, label: 'overview.exploreShiftPlanning' as const }
    : canAccessFeature(user, 'schedule') ? { path: paths.schedule, label: 'overview.exploreMySchedule' as const }
      : { path: paths.profile, label: 'account.title' as const };
  const availableAreas = areas.filter(area => canAccessFeature(user, area.feature));
  const availableSteps = steps.filter(step => hasPermission(user, step.permission) && canAccessFeature(user, step.feature));
  const [guideOpen, setGuideOpen] = useState(false);
  return <>
    <PageHeader eyebrow={t("common.teamWorkspace")} title={t("overview.yourPlanningWorkspace")}
      description={t("overview.aHomeForYourPeopleTheirShiftsAndThe")}
      actions={<Button variant="secondary" onClick={() => setGuideOpen(true)}><Icon name="info" size={18} />{t("overview.workspaceGuide")}</Button>} />
    <section className="welcome-panel" aria-labelledby="welcome-title">
      <div className="welcome-panel__copy">
        <Badge tone="success">{t("overview.workspacePreview")}</Badge>
        <h2 id="welcome-title"><Trans i18nKey="overview.welcomeTitle" components={{ lineBreak: <br className="desktop-break" /> }} /></h2>
        <p>{t("overview.keepYourTeamConnectedThroughASharedPlanYour")}</p>
        <Link to={entry.path} className="button button--primary button--md">{t(entry.label)}<Icon name="arrow" size={18} /></Link>
      </div>
      <div className="planning-illustration" aria-hidden="true">
        <div className="illustration-heading"><span className="illustration-icon"><Icon name="calendar" /></span><span>{t("overview.aWellPlannedWeek")}</span><span className="illustration-check"><Icon name="check" size={14} /></span></div>
        <div className="illustration-days">{(['overview.monday', 'overview.tuesday', 'overview.wednesday', 'overview.thursday', 'overview.friday'] as const).map((day, index) => <span key={index}>{t(day)}</span>)}</div>
        <div className="illustration-grid">{Array.from({ length: 15 }, (_, index) => <span key={index} className={`illustration-cell illustration-cell--${index % 4}`} />)}</div>
        <div className="illustration-footer"><span className="illustration-avatars"><i>{t("overview.ab")}</i><i>{t("overview.mk")}</i><i>{t("overview.jd")}</i></span><span>{t("overview.peopleAndPlansTogether")}</span></div>
      </div>
    </section>
    {availableAreas.length > 0 && <section className="overview-section" aria-labelledby="areas-title">
      <div className="section-heading"><h2 id="areas-title">{t("overview.everythingHasItsPlace")}</h2><span>{t("overview.exploreYourWorkspace")}</span></div>
      <div className="area-grid">{availableAreas.map(area => <Card className="area-card" key={area.path}>
        <span className="area-card__icon"><Icon name={area.icon} size={24} /></span>
        <h3>{t(area.title)}</h3><p>{t(area.description)}</p>
        <Link to={area.path}>{t(area.label)}<Icon name="arrow" size={17} /></Link>
      </Card>)}</div>
    </section>}
    {availableSteps.length > 0 && <section className="overview-section" aria-labelledby="getting-started-title">
      <div className="section-heading"><h2 id="getting-started-title">{t("overview.gettingStarted")}</h2><Badge>{t("overview.plannedWorkflow")}</Badge></div>
      <Card className="getting-started"><ol>{availableSteps.map((step, index) => <li key={t(step.title)}>
        <span className="step-number">{t("overview.stepNumber", { number: String(index + 1).padStart(2, '0') })}</span><div><h3>{t(step.title)}</h3><p>{t(step.description)}</p></div>
        <Link to={step.path} className="step-link" aria-label={t("overview.exploreTitle", { title: t(step.title) })}><Icon name="arrow" /></Link>
      </li>)}</ol></Card>
    </section>}
    <Dialog open={guideOpen} onClose={() => setGuideOpen(false)} title={t("overview.howPlanningFitsTogether")}
      description={t("overview.buildASharedScheduleAroundYourTeamSWorking")}
      footer={<Button onClick={() => setGuideOpen(false)}>{t("overview.gotIt")}</Button>}>
      <ol className="guide-steps">{steps.map(step => <li key={t(step.title)}><h3>{t(step.title)}</h3><p>{t(step.description)}</p></li>)}</ol>
      <p className="field-hint">{t("overview.businessToolsArePlannedForNowYouCanExplore")}</p>
    </Dialog>
  </>;
}
