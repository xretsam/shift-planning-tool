import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { errorMessage } from '../../../shared/i18n/messages';
import { useContractMutation } from '../api/useContractQueries';
import { canManageContracts, contractError, type Contract } from '../model/contracts';

export function DeleteContractDialog({ contract, onClose, onDeleted }: { contract: Contract; onClose: () => void; onDeleted: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const owner = useResourceDetail('users', contract.userId!);
  const mutation = useContractMutation(() => { onDeleted(); onClose(); });
  const allowed = owner.isSuccess && canManageContracts(account.data, owner.data);
  return <ConfirmDialog title={t('contracts.deleteTitle')} description={t('contracts.deleteDescription', { name: contract.userFullName, from: contract.validFrom, to: contract.validTo })}
    hint={t('contracts.changesAffectAssignments')} action={t('departments.deleteAction')} pending={mutation.isPending} allowed={allowed} checking={owner.isPending}
    error={mutation.isError ? contractError(mutation.error) : owner.isError ? errorMessage(owner.error) : undefined}
    onClose={onClose} onConfirm={() => { if (owner.data) mutation.mutate({ kind: 'delete', contract, employee: owner.data }); }} />;
}
