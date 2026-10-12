import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { hasPermission } from '../../../app/session/authorization.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import '../../../shared/i18n/validation.ts';

export type Department = components['schemas']['DepartmentResponse'];
export const departmentSchema = z.object({
  name: z.string().trim().min(1, 'departments.nameRequired').max(100, 'departments.nameTooLong'),
});
export type DepartmentValues = z.infer<typeof departmentSchema>;
export type DepartmentWrite = { kind: 'create'; name: string } | { kind: 'rename'; id: number; name: string };

export function canManageDepartments(user: components['schemas']['UserResponse'] | undefined) {
  return hasPermission(user, 'DEPARTMENT_VIEW') && hasPermission(user, 'DEPARTMENT_EDIT');
}

export function departmentListRequest(params: URLSearchParams): ResourceListRequest<'departments'> {
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 20);
  return {
    name: params.get('name')?.trim() || undefined,
    page: Number.isSafeInteger(page) && page >= 0 ? page : 0,
    size: [10, 20, 50, 100].includes(size) ? size : 20,
    sort: ['name,asc', 'id,asc'],
  };
}

export function departmentListParams(request: Pick<ResourceListRequest<'departments'>, 'name' | 'page' | 'size'>) {
  const params = new URLSearchParams();
  if (request.name?.trim()) params.set('name', request.name.trim());
  if (request.page && request.page > 0) params.set('page', String(request.page));
  if (request.size && request.size !== 20) params.set('size', String(request.size));
  return params;
}

export function departmentErrorMessage(error: unknown, operation: 'save' | 'delete'): string {
  if (error instanceof ApiError) {
    if (error.errorCode === 'DUPLICATE_ENTITY') return translate('departments.duplicateName');
    // The API uses a general validation code for dependency errors. Preserve its
    // specific explanation (for example, employees still assigned to a department).
    if (operation === 'delete' && error.errorCode === 'VALIDATION_ERROR' && error.message) return error.message;
  }
  return errorMessage(error);
}
