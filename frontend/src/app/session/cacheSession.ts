import type { QueryClient } from '@tanstack/react-query';

const generations = new WeakMap<QueryClient, number>();
export function cacheSessionGeneration(client: QueryClient): number { return generations.get(client) ?? 0; }
export function advanceCacheSession(client: QueryClient): void { generations.set(client, cacheSessionGeneration(client) + 1); }
