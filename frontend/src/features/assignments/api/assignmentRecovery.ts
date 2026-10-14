import type { QueryClient } from '@tanstack/react-query';
import { invalidateResourceChange, resourceKeys, type QueryScope } from '../../../app/api/resourceQueries.ts';
import { isAssignmentConflict } from '../model/assignments.ts';

export async function refreshAfterAssignmentConflict(client: QueryClient, scope: QueryScope, error: unknown) {
  if (!isAssignmentConflict(error)) return;
  await Promise.all([
    invalidateResourceChange(client, scope, 'shift-assignments'),
    ...(['users', 'contracts'] as const).map(resource => client.invalidateQueries({ queryKey: resourceKeys.resource(scope, resource) })),
  ]);
}
