import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import type { components } from '../../../shared/api/generated/schema';
import { recordPath } from '../../../shared/api/pagination.ts';
import { departmentSchema, type Department, type DepartmentWrite } from '../model/departments.ts';

export function saveDepartment(api: ApiClient, operation: DepartmentWrite): Promise<Department> {
  const values = departmentSchema.parse({ name: operation.name });
  if (operation.kind === 'create') {
    const body: components['schemas']['CreateDepartmentRequest'] = values;
    return api.post<Department, typeof body>('/api/departments', body);
  }
  const body: components['schemas']['UpdateDepartmentRequest'] = values;
  return api.patch<Department, typeof body>(recordPath('departments', operation.id), body);
}

export function deleteDepartment(api: ApiClient, id: number): Promise<void> {
  return api.delete(recordPath('departments', id));
}
