import { useTranslation } from 'react-i18next';
import type { TranslationKey } from '../shared/i18n/i18n';
import { useLocation } from 'react-router-dom';
import { paths } from '../app/router/paths';
import { FeaturePlaceholder } from '../shared/components/layout/FeaturePlaceholder';
import type { IconName } from '../shared/components/ui/Icon';

const sections: Record<string, { title: TranslationKey; description: TranslationKey; icon: IconName; capabilities: TranslationKey[] }> = {
  [paths.schedule]: { title: "navigation.mySchedule", description: "planned.yourAssignmentsAndTheWeekAheadInOnePlace", icon: 'calendar',
    capabilities: ["planned.viewYourPersonalCalendarAndAssignments", "planned.seeShiftDetailsAndTiming", "planned.declineAnUpcomingAssignment"] },
  [paths.notifications]: { title: "navigation.notifications", description: "planned.stayUpToDateWithChangesToYourAssignments", icon: 'bell',
    capabilities: ["planned.readAssignmentAndCancellationUpdates", "planned.markNotificationsAsRead", "planned.openTheRelatedShiftOrAssignment"] },
  [paths.shiftTypes]: { title: "navigation.shiftTypes", description: "planned.defineTheWorkingPatternsYourDepartmentsUse", icon: 'clock',
    capabilities: ["planned.setStartTimesDurationsAndColors", "planned.manageShiftTypesForEachDepartment", "planned.activateOrDeactivateShiftTypes"] },
  [paths.roles]: { title: "navigation.rolesPermissions", description: "planned.giveEachPersonTheRightAccessToYourWorkspace", icon: 'shield',
    capabilities: ["planned.viewRolesAndTheirPermissions", "planned.manageCustomRoles", "planned.setRoleManagementAndAssignmentLimits"] },
  [paths.audit]: { title: "navigation.auditHistory", description: "planned.followActivityAndChangesAcrossYourOrganization", icon: 'history',
    capabilities: ["planned.browseTheActivityLog", "planned.seeWhoMadeEachChangeAndWhen", "planned.openIndividualActivityDetails"] },
};

export function PlannedPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const section = sections[pathname];
  if (!section) return null;
  return <FeaturePlaceholder title={t(section.title)} description={t(section.description)} icon={section.icon}
    capabilities={section.capabilities.map(key => t(key))} overviewPath={paths.root} />;
}
