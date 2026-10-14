import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { canCreateShift, canEditShift, shiftActionAllowed, type Shift } from '../model/planning';
import { executeShiftOperation, type ShiftOperation } from './planningApi';

export function useShiftMutation(onSuccess: (result: Shift | void, operation: ShiftOperation) => void, onError?: (error: Error) => void) {
  return useResourceMutation<ShiftOperation, Shift | void>('shifts', {
    canMutate: (actor, operation) => operation.kind === 'create' ? canCreateShift(actor, operation.values.departmentId)
      : operation.kind === 'update' ? canEditShift(actor, operation.record)
      : shiftActionAllowed(actor, operation.record, operation.kind, operation.assignments),
    mutationFn: executeShiftOperation, onSuccess, onError,
  });
}
