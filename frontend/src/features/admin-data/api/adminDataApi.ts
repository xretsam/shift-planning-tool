import type { ApiClient } from '../../../shared/api/ApiClient';
import type { AdminRecord, ResourceDefinition } from '../model/resources';

export interface RecordPage {
  content: AdminRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function listPath(resource: ResourceDefinition, page: number, size: number,
  filters: Record<string, string>, userId: number): string {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  for (const field of resource.filters) {
    const value = filters[field.key]?.trim();
    if (value) query.set(field.key, value);
  }
  if (resource.key === 'notifications' && !query.has('userId')) query.set('userId', String(userId));
  if (resource.key === 'roles') return '/api/roles';
  query.set('sort', 'id,asc');
  return `/api/${resource.key}?${query}`;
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
  const rows: AdminRecord[] = [];
  for (let page = 0; ; page++) {
    const result = await getRecords(api, resource, page, 100, {}, 0, signal);
    rows.push(...result.content);
    if (page + 1 >= result.totalPages) return rows;
  }
}
