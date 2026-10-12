import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { ContractList } from '../../features/contracts/components/ContractList';
import { ActiveContractPanel } from '../../features/contracts/components/ActiveContractPanel';
import { routeId } from '../../shared/api/listState';

export function ContractsPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const userId = routeId(params.get('userId') ?? undefined);
  const owner = useResourceDetail('users', userId ?? 0, Boolean(userId));
  return <><PageHeader eyebrow={t('navigation.organization')} title={t('navigation.contracts')} description={t('contracts.description')} />
    <ContractList />{owner.isSuccess && <ActiveContractPanel employee={owner.data} />}</>;
}
