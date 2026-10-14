import { useQueryClient } from '@tanstack/react-query';
import { useQueryScope, useResourceMutation } from '../../../app/api/useResourceQueries';
import { canAssignShift, canCancelAssignment, type Assignment } from '../../shift-planning/model/planning';
import { refreshAfterAssignmentConflict } from './assignmentRecovery';
import { executeAssignmentOperation, type AssignmentOperation } from './assignmentsApi';

export function useAssignmentMutation(onSuccess: () => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useResourceMutation<AssignmentOperation, Assignment>('shift-assignments', {
    canMutate: (actor, operation) => operation.kind === 'cancel' ? canCancelAssignment(actor, operation.record)
      : canAssignShift(actor, operation.shift, operation.assignments) && !operation.assignments.some(row => row.assignedUserId === operation.assignedUserId),
    mutationFn: executeAssignmentOperation, onSuccess,
    onError: error => { void refreshAfterAssignmentConflict(client, scope, error); },
  });
}
