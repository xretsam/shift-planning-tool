import type { components, operations } from './generated/schema';
import type { ApiClient } from './ApiClient.ts';
import { pagination, queryPath, recordPath, type Page, type PageRequest, type QueryValue } from './pagination.ts';

type Schemas = components['schemas'];
export interface ResourceResponses {
  departments: Schemas['DepartmentResponse']; users: Schemas['UserResponse']; contracts: Schemas['ContractResponse'];
  'shift-types': Schemas['ShiftTypeResponse']; shifts: Schemas['ShiftResponse'];
  'shift-assignments': Schemas['ShiftAssignmentResponse']; roles: Schemas['RoleResponse'];
  notifications: Schemas['NotificationResponse']; 'audit-logs': Schemas['AuditLogResponse'];
}
export type ResourceName = keyof ResourceResponses;
type Filters<O extends 'getUsers' | 'getDepartments' | 'getContracts' | 'getShifts' | 'getShiftTypes' | 'getNotifications'> = Omit<operations[O]['parameters']['query'], 'pageable'>;
interface ResourceFilters {
  departments: Filters<'getDepartments'>; users: Filters<'getUsers'>; contracts: Filters<'getContracts'>;
  shifts: Filters<'getShifts'>; 'shift-types': Filters<'getShiftTypes'>;
  // Spring MVC binds these filter fields flat, although OpenAPI describes a filter object.
  'shift-assignments': Schemas['ShiftAssignmentFilterRequest'];
  roles: Record<never, never>; notifications: Filters<'getNotifications'>; 'audit-logs': Record<never, never>;
}
export type ResourceListRequest<K extends ResourceName> = ResourceFilters[K] & PageRequest;

export async function resourcePage<K extends ResourceName>(api: ApiClient, resource: K, request: ResourceListRequest<K>, signal?: AbortSignal): Promise<Page<ResourceResponses[K]>> {
  const { page, size } = pagination(request);
  if (resource === 'roles') {
    const roles = await api.get<ResourceResponses[K][]>('/api/roles', { signal });
    return { content: roles.slice(page * size, (page + 1) * size), page, size, totalElements: roles.length, totalPages: Math.ceil(roles.length / size) };
  }
  return api.get<Page<ResourceResponses[K]>>(queryPath(`/api/${resource}`, {
    ...request as Record<string, QueryValue>, page, size,
  }), { signal });
}

export function resourceDetail<K extends ResourceName>(api: ApiClient, resource: K, id: number, signal?: AbortSignal): Promise<ResourceResponses[K]> {
  return api.get<ResourceResponses[K]>(recordPath(resource, id), { signal });
}
