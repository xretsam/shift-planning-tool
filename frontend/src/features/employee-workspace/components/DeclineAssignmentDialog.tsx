import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceDetail } from '../../../app/api/useResourceQueries';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { displayValue } from '../../../shared/i18n/messages';
import { assignmentError } from '../../assignments/model/assignments';
import { usePlanningClock } from '../../shift-planning/components/usePlanningClock';
import type { Assignment } from '../../shift-planning/model/planning';
import { canDeclineOwnAssignment } from '../model/workspace';
import { useDeclineAssignment } from '../api/useDeclineAssignment';

export function DeclineAssignmentDialog({ record, onClose, onSaved }: { record: Assignment; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const current = useResourceDetail('shift-assignments', record.id!);
  const mutation = useDeclineAssignment(() => { onSaved(); onClose(); });
  const allowed = current.isSuccess && canDeclineOwnAssignment(account.data, current.data, now);
  return <ConfirmDialog title={t('workspace.declineTitle')} description={t('workspace.declineDescription', {
    shift: record.shiftTypeName, start: displayValue(record.shiftStartDateTime, 'shiftStartDateTime') })}
    action={t('workspace.decline')} hint={t('workspace.declineHint')} pending={mutation.isPending} checking={current.isFetching} allowed={allowed}
    error={mutation.isError ? assignmentError(mutation.error) : current.isError ? assignmentError(current.error) : current.isSuccess && !allowed ? t('workspace.declineUnavailable') : undefined}
    onClose={onClose} onConfirm={() => { if (allowed && !current.isFetching) mutation.mutate(current.data); }} />;
}
