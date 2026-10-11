import { useTranslation } from 'react-i18next';
import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function DepartmentsPage() {
  const { t } = useTranslation();
  return <FeaturePlaceholder title={t("navigation.departments")} description={t("planned.organizeYourTeamsAndGiveEveryEmployeeAPlace")} icon="building"
    capabilities={[t("planned.browseAndSearchDepartments"), t("planned.createAndRenameDepartments"), t("planned.manageDepartmentRecords")]} overviewPath={paths.root} />;
}
