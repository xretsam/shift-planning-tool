import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { canCreateEmployee, canEditEmployee, canChangeEmployeeStatus, canChangeEmployeeRole, type Employee } from '../model/employees';
import { executeEmployeeOperation, type EmployeeOperation } from './employeesApi';

export function useEmployeeMutation(onSuccess: (result: Employee | void, operation: EmployeeOperation) => void, onError?: (error: Error) => void) {
  return useResourceMutation<EmployeeOperation, Employee | void>('users', {
    canMutate: (actor, operation) => operation.kind === 'create' ? canCreateEmployee(actor, operation.values.departmentId)
      : operation.kind === 'update' ? canEditEmployee(actor, operation.employee)
        : operation.kind === 'activate' || operation.kind === 'deactivate' ? canChangeEmployeeStatus(actor, operation.employee, operation.kind === 'activate')
          : canChangeEmployeeRole(actor, operation.employee, operation.role, operation.kind === 'assignRole'),
    mutationFn: executeEmployeeOperation, onSuccess, onError,
  });
}
