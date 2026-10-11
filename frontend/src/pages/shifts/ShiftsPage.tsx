import { useTranslation } from 'react-i18next';
import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function ShiftsPage() {
  const { t } = useTranslation();
  return <FeaturePlaceholder title={t("navigation.shiftPlanning")} description={t("planned.buildASharedScheduleAndKeepAnEyeOn")} icon="calendar"
    capabilities={[t("planned.planShiftsInACalendarOrList"), t("planned.publishDraftsAndManageStaffing"), t("planned.assignEmployeesAndHandleCancellations")]} overviewPath={paths.root} />;
}
