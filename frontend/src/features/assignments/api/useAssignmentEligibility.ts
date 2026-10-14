import { useResourceOptions } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useActiveContract } from '../../contracts/api/useContractQueries';
import type { Employee } from '../../employees/model/employees';
import { canCheckEligibility, overlapRequest, overlappingAssignments } from '../model/assignments';
import type { Shift } from '../../shift-planning/model/planning';

export function useAssignmentEligibility(shift: Shift, employee?: Employee) {
  const account = useCurrentUser();
  const enabled = canCheckEligibility(account.data, shift, employee);
  const contract = useActiveContract(enabled ? employee : undefined, shift.date ?? '');
  const assignments = useResourceOptions('shift-assignments', enabled ? overlapRequest(shift, employee!.id!) : {}, enabled);
  const overlaps = assignments.isSuccess && employee ? overlappingAssignments(shift, employee.id!, assignments.data) : undefined;
  return { enabled, contract, assignments, overlaps, checking: enabled && (contract.isPending || assignments.isPending || contract.isFetching || assignments.isFetching),
    error: enabled ? contract.error ?? assignments.error : null,
    ready: enabled && contract.isSuccess && assignments.isSuccess && !contract.isFetching && !assignments.isFetching,
    refresh: () => { if (enabled) { void contract.refetch(); void assignments.refetch(); } } };
}
