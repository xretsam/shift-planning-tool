import { useResourceMutation } from '../../../app/api/useResourceQueries';
import { canManageDepartments, type Department, type DepartmentWrite } from '../model/departments';
import { deleteDepartment, saveDepartment } from './departmentsApi';

export function useSaveDepartment(onSuccess: (department: Department, operation: DepartmentWrite) => void, onError: (error: Error) => void) {
  return useResourceMutation<DepartmentWrite, Department>('departments', {
    canMutate: user => canManageDepartments(user),
    mutationFn: (api, operation) => saveDepartment(api, operation),
    onSuccess, onError,
  });
}

export function useDeleteDepartment(onSuccess: () => void) {
  return useResourceMutation<number, void>('departments', {
    canMutate: user => canManageDepartments(user),
    mutationFn: (api, id) => deleteDepartment(api, id),
    onSuccess,
  });
}
