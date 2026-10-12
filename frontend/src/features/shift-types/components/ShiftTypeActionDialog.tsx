import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { useShiftTypeMutation } from '../api/useShiftTypeMutation';
import { canManageShiftType, shiftTypeError, type ShiftType } from '../model/shiftTypes';

export function ShiftTypeActionDialog({ record, action, onClose, onSaved }: { record: ShiftType; action: 'activate' | 'deactivate' | 'delete'; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const query = useResourceDetail('shift-types', record.id!);
  const current = query.data ?? record;
  const allowed = query.isSuccess && canManageShiftType(account.data, current)
    && (action === 'activate' ? current.active === false : action === 'deactivate' ? current.active === true : true);
  const mutation = useShiftTypeMutation(() => { onSaved(); onClose(); });
  const labels = { activate: 'shiftTypes.activateAction', deactivate: 'shiftTypes.deactivateAction', delete: 'departments.deleteAction' } as const;
  const descriptions = { activate: 'shiftTypes.activateDescription', deactivate: 'shiftTypes.deactivateDescription', delete: 'shiftTypes.deleteDescription' } as const;
  return <ConfirmDialog title={t(labels[action])} action={t(labels[action])} description={t(descriptions[action], { name: current.name })}
    hint={action === 'delete' ? t('shiftTypes.deleteHint') : undefined} pending={mutation.isPending} checking={query.isPending} allowed={allowed}
    error={mutation.isError ? shiftTypeError(mutation.error) : query.isError ? shiftTypeError(query.error) : undefined}
    onClose={onClose} onConfirm={() => mutation.mutate({ kind: action, record: current })} />;
}
