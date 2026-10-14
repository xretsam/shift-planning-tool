import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { canCreateShift, canEditShift, canAssignShift, canCancelAssignment, shiftActionAllowed, type Assignment, type Shift } from '../model/planning';
import { executeShiftOperation, executeAssignmentOperation, type ShiftOperation, type AssignmentOperation } from './planningApi';

export function useShiftMutation(onSuccess: (result: Shift | void, operation: ShiftOperation) => void, onError?: (error: Error) => void) {
  return useResourceMutation<ShiftOperation, Shift | void>('shifts', {
    canMutate: (actor, operation) => operation.kind === 'create' ? canCreateShift(actor, operation.values.departmentId)
      : operation.kind === 'update' ? canEditShift(actor, operation.record)
      : shiftActionAllowed(actor, operation.record, operation.kind, operation.assignments),
    mutationFn: executeShiftOperation, onSuccess, onError,
  });
}
export function useAssignmentMutation(onSuccess: () => void) {
  return useResourceMutation<AssignmentOperation, Assignment>('shift-assignments', {
    canMutate: (actor, operation) => operation.kind === 'cancel' ? canCancelAssignment(actor, operation.record)
      : canAssignShift(actor, operation.shift, operation.assignments) && !operation.assignments.some(row => row.assignedUserId === operation.assignedUserId),
    mutationFn: executeAssignmentOperation, onSuccess,
  });
}
