import { translate } from '../i18n/i18n.ts';

export interface PageRequest { page?: number; size?: number; sort?: string[]; }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; }
export type QueryValue = string | number | boolean | readonly string[] | null | undefined;

export function pagination(request: PageRequest = {}): Required<Pick<PageRequest, 'page' | 'size'>> {
  const page = request.page ?? 0;
  const size = request.size ?? 20;
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > 100) {
    throw new RangeError(translate('api.invalidPagination'));
  }
  return { page, size };
}

export function queryPath(path: string, values: Record<string, QueryValue>): string {
  const [base, existing = ''] = path.split('?');
  const params = new URLSearchParams(existing);
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === '') continue;
    params.delete(key);
    if (Array.isArray(value)) value.forEach(entry => params.append(key, entry));
    else params.set(key, String(value));
  }
  return params.size ? `${base}?${params}` : base;
}

export function recordPath(resource: string, id: number): string {
  if (!Number.isSafeInteger(id) || id <= 0) throw new RangeError(translate('api.invalidRecordId'));
  return `/api/${resource}/${id}`;
}

/** For lookups and calendar ranges, follow every page and propagate cancellation. */
export async function allPages<T>(load: (page: number, size: number, signal?: AbortSignal) => Promise<Page<T>>, signal?: AbortSignal): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 0; ; page++) {
    signal?.throwIfAborted();
    const result = await load(page, 100, signal);
    rows.push(...result.content);
    if (page + 1 >= result.totalPages) return rows;
  }
}
