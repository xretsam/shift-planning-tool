import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { canCreateShiftType, canManageShiftType, type ShiftType } from '../model/shiftTypes';
import { executeShiftTypeOperation, type ShiftTypeOperation } from './shiftTypesApi';

export function useShiftTypeMutation(onSuccess: (result: ShiftType | void, operation: ShiftTypeOperation) => void, onError?: (error: Error) => void) {
  return useResourceMutation<ShiftTypeOperation, ShiftType | void>('shift-types', {
    canMutate: (actor, operation) => operation.kind === 'create' ? canCreateShiftType(actor, operation.values.departmentId)
      : canManageShiftType(actor, operation.record) && (operation.kind === 'activate' ? operation.record.active === false : operation.kind === 'deactivate' ? operation.record.active === true : true),
    mutationFn: (api, operation) => executeShiftTypeOperation(api, operation), onSuccess, onError,
  });
}
