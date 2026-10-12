import { useQuery } from '@tanstack/react-query';
import { useQueryScope, useResourceMutation } from '../../../app/api/useResourceQueries';
import { resourceKeys, accessVersion, retryApiQuery } from '../../../app/api/resourceQueries';
import { canViewEmployee, type Employee } from '../../employees/model/employees';
import { canManageContracts, type Contract } from '../model/contracts';
import { activeContract, executeContractOperation, type ContractOperation } from './contractsApi';
import { z } from 'zod';
import { ApiError } from '../../../shared/api/ApiClient';
import { translate } from '../../../shared/i18n/i18n';

export function useContractMutation(onSuccess: (result: Contract | void, operation: ContractOperation) => void, onError?: (error: Error) => void) {
  return useResourceMutation<ContractOperation, Contract | void>('contracts', {
    canMutate: (actor, operation) => canManageContracts(actor, operation.employee)
      && (operation.kind === 'create' ? operation.values.userId === operation.employee.id : operation.contract.userId === operation.employee.id),
    mutationFn: (api, operation) => executeContractOperation(api, operation), onSuccess, onError,
  });
}
export function useActiveContract(employee: Employee | undefined, date: string) {
  const { scope, enabled, api } = useQueryScope();
  return useQuery({ queryKey: [...resourceKeys.resource(scope, 'contracts'), accessVersion(scope.user), 'active', employee?.id, date],
    enabled: enabled && canViewEmployee(scope.user, employee) && z.iso.date().safeParse(date).success,
    queryFn: ({ signal }) => {
      if (!canViewEmployee(scope.user, employee)) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      return activeContract(api, employee!.id!, date, signal);
    }, retry: retryApiQuery });
}
