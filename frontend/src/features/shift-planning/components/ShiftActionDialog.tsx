import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceDetail, useResourceOptions } from '../../../app/api/useResourceQueries';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { useShiftMutation } from '../api/usePlanningMutation';
import { shiftActionAllowed, fullStaffingScope, planningError, type Shift } from '../model/planning';
import { usePlanningClock } from './usePlanningClock';

export function ShiftActionDialog({ record, action, onClose, onSaved }: { record: Shift; action: 'publish' | 'cancel' | 'delete'; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const current = useResourceDetail('shifts', record.id!);
  const needsHistory = action === 'delete';
  const assignments = useResourceOptions('shift-assignments', { shiftId: record.id }, needsHistory && fullStaffingScope(account.data, record.departmentId));
  const allowed = current.isSuccess && shiftActionAllowed(account.data, current.data, action, assignments.data, now);
  const mutation = useShiftMutation(() => { onSaved(); onClose(); });
  return <ConfirmDialog title={t(`planning.${action}Title`)} description={t(`planning.${action}Description`, { name: record.shiftTypeName, date: record.date })}
    hint={t(`planning.${action}Hint`)} action={t(`planning.${action}`)} pending={mutation.isPending} allowed={allowed}
    checking={current.isFetching || needsHistory && assignments.isFetching} error={mutation.isError ? planningError(mutation.error) : current.isError ? planningError(current.error) : needsHistory && assignments.isError ? planningError(assignments.error) : undefined}
    onClose={onClose} onConfirm={() => { if (allowed && !current.isFetching && !(needsHistory && assignments.isFetching)) mutation.mutate({ kind: action, record: current.data, assignments: assignments.data }); }} />;
}
