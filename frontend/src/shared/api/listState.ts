export function routeId(value: string | undefined): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function listState(params: URLSearchParams, prefix = '') {
  const page = Number(params.get(`${prefix}page`) ?? 0);
  const size = Number(params.get(`${prefix}size`) ?? 20);
  return { page: Number.isSafeInteger(page) && page >= 0 ? page : 0, size: [10, 20, 50, 100].includes(size) ? size : 20 };
}

export function updateListParams(params: URLSearchParams, values: Record<string, string | number | boolean | undefined>, prefix = '') {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(values)) {
    next.delete(`${prefix}${key}`);
    if (value !== undefined && value !== '' && !(key === 'page' && value === 0) && !(key === 'size' && value === 20)) next.set(`${prefix}${key}`, String(value));
  }
  return next;
}
