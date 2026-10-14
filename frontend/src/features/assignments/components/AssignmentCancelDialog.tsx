import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { displayValue } from '../../../shared/i18n/messages';
import { canCancelAssignment, type Assignment } from '../../shift-planning/model/planning';
import { usePlanningClock } from '../../shift-planning/components/usePlanningClock';
import { useAssignmentMutation } from '../api/useAssignmentMutation';
import { assignmentError } from '../model/assignments';

export function AssignmentCancelDialog({ record, onClose, onSaved }: { record: Assignment; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const current = useResourceDetail('shift-assignments', record.id!);
  const mutation = useAssignmentMutation(() => { onSaved(); onClose(); });
  return <ConfirmDialog title={t('planning.cancelAssignmentTitle')} description={t('assignments.cancelDescription', {
    name: record.assignedUserFullName, shift: record.shiftTypeName, start: displayValue(record.shiftStartDateTime, 'shiftStartDateTime') })}
    hint={t('planning.cancelAssignmentHint')} action={t('planning.cancelAssignment')} pending={mutation.isPending} checking={current.isFetching}
    allowed={current.isSuccess && canCancelAssignment(account.data, current.data, now)}
    error={mutation.isError ? assignmentError(mutation.error) : current.isError ? assignmentError(current.error) : undefined} onClose={onClose}
    onConfirm={() => { if (current.isSuccess && !current.isFetching && canCancelAssignment(account.data, current.data, now)) mutation.mutate({ kind: 'cancel', record: current.data }); }} />;
}
