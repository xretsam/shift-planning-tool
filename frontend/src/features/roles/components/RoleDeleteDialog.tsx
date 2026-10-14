import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { canManageRole, roleError, type Role } from '../model/roles';
import { useRoleMutation } from '../api/useRoleMutation';

export function RoleDeleteDialog({ record, onClose, onDeleted }: { record: Role; onClose: () => void; onDeleted: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const query = useResourceDetail('roles', record.id!);
  const current = query.data ?? record;
  const mutation = useRoleMutation(() => { onDeleted(); onClose(); });
  return <ConfirmDialog title={t('roles.deleteTitle')} action={t('departments.deleteAction')} description={t('roles.deleteDescription', { name: current.name })}
    hint={t('roles.deleteHint')} pending={mutation.isPending} checking={query.isPending || query.isFetching}
    allowed={query.isSuccess && canManageRole(account.data, current, 'delete')}
    error={mutation.isError ? roleError(mutation.error) : query.isError ? roleError(query.error) : undefined}
    onClose={onClose} onConfirm={() => mutation.mutate({ kind: 'delete', record: current })} />;
}
