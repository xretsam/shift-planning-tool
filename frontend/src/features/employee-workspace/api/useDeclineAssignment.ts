import { useQueryClient } from '@tanstack/react-query';
import { useQueryScope, useResourceMutation } from '../../../app/api/useResourceQueries';
import { canDeclineOwnAssignment } from '../model/workspace';
import { declineOwnAssignment } from './declineAssignment';
import { refreshAfterAssignmentConflict } from '../../assignments/api/assignmentRecovery';
import type { Assignment } from '../../shift-planning/model/planning';

export function useDeclineAssignment(onSuccess: () => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useResourceMutation<Assignment, Assignment>('shift-assignments', {
    canMutate: canDeclineOwnAssignment,
    mutationFn: (api, record, actor) => declineOwnAssignment(api, actor.id!, record), onSuccess,
    onError: error => { void refreshAfterAssignmentConflict(client, scope, error); },
  });
}
