import { useTranslation } from 'react-i18next';
import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function UsersPage() {
  const { t } = useTranslation();
  return <FeaturePlaceholder title={t("navigation.employees")} description={t("planned.thePeopleBehindYourPlanTogetherInOneDirectory")} icon="users"
    capabilities={[t("planned.searchAndFilterTheEmployeeDirectory"), t("planned.manageEmployeeDetailsAndAccountStatus"), t("planned.viewContractsAssignmentsAndRoles")]} overviewPath={paths.root} />;
}
