import { useTranslation } from 'react-i18next';
import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function ContractsPage() {
  const { t } = useTranslation();
  return <FeaturePlaceholder title={t("navigation.contracts")} description={t("planned.keepWorkingArrangementsClearAndUpToDate")} icon="file"
    capabilities={[t("planned.viewContractHistoryAndActiveContracts"), t("planned.manageWorkingHoursAndValidityDates"), t("planned.updateContractTypesAndStatuses")]} overviewPath={paths.root} />;
}
