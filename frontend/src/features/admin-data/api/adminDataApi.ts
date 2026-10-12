import type { ApiClient } from '../../../shared/api/ApiClient';
import type { AdminRecord, ResourceDefinition } from '../model/resources';
import { allPages, pagination, queryPath } from '../../../shared/api/pagination.ts';

export interface RecordPage {
  content: AdminRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function listPath(resource: ResourceDefinition, page: number, size: number,
  filters: Record<string, string>, userId: number): string {
  const values: Record<string, string | number> = { ...pagination({ page, size }) };
  for (const field of resource.filters) {
    const value = filters[field.key]?.trim();
    if (value) values[field.key] = value;
  }
  if (resource.key === 'notifications' && !('userId' in values)) values.userId = userId;
  if (resource.key === 'roles') return '/api/roles';
  values.sort = 'id,asc';
  return queryPath(`/api/${resource.key}`, values);
}

export async function getRecords(api: ApiClient, resource: ResourceDefinition, page: number, size: number,
  filters: Record<string, string>, userId: number, signal?: AbortSignal): Promise<RecordPage> {
  const result = await api.get<RecordPage | AdminRecord[]>(listPath(resource, page, size, filters, userId), { signal });
  if (Array.isArray(result)) return {
    content: result.slice(page * size, (page + 1) * size), page, size,
    totalElements: result.length, totalPages: Math.ceil(result.length / size),
  };
  return result;
}

export async function getAllRecords(api: ApiClient, resource: ResourceDefinition, signal?: AbortSignal): Promise<AdminRecord[]> {
  return allPages((page, size, pageSignal) => getRecords(api, resource, page, size, {}, 0, pageSignal), signal);
}
