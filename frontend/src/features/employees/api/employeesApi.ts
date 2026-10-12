import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import type { components } from '../../../shared/api/generated/schema';
import { recordPath } from '../../../shared/api/pagination.ts';
import { employeeSchema, employeeUpdate, type Employee, type EmployeeValues, type Role } from '../model/employees.ts';

export type EmployeeOperation = { kind: 'create'; values: EmployeeValues }
  | { kind: 'update'; employee: Employee; values: EmployeeValues }
  | { kind: 'activate'; employee: Employee } | { kind: 'deactivate'; employee: Employee }
  | { kind: 'assignRole'; employee: Employee; role: Role } | { kind: 'removeRole'; employee: Employee; role: Role };

export function executeEmployeeOperation(api: ApiClient, operation: EmployeeOperation, actor: Employee): Promise<Employee | void> {
  if (operation.kind === 'create') {
    const body: components['schemas']['CreateUserRequest'] = employeeSchema.parse(operation.values);
    return api.post<Employee, typeof body>('/api/users', body);
  }
  const path = recordPath('users', operation.employee.id!);
  if (operation.kind === 'update') {
    const body = employeeUpdate(actor, operation.employee, employeeSchema.parse(operation.values));
    if (!Object.keys(body).length) throw new Error('admin.noChanges');
    return api.patch<Employee, typeof body>(path, body);
  }
  if (operation.kind === 'activate' || operation.kind === 'deactivate') return api.patch<Employee>(`${path}/${operation.kind}`);
  recordPath('roles', operation.role.id!);
  const rolePath = `${path}/roles/${operation.role.id}`;
  return operation.kind === 'assignRole' ? api.post(rolePath) : api.delete(rolePath);
}
