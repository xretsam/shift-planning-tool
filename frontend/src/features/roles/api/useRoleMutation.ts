import { useQueryClient } from '@tanstack/react-query';
import { useResourceMutation, useQueryScope } from '../../../app/api/useResourceQueries';
import { canSaveRole, canManageRole, type Role } from '../model/roles';
import { executeAuthorizedRoleOperation, type RoleOperation } from './rolesApi';
import { cacheSessionGeneration } from '../../../app/session/cacheSession';
import { isCurrentMutation } from '../../../app/api/resourceQueries';

export function useRoleMutation(onSuccess: (result: Role | void, operation: RoleOperation) => void, onError?: (error: Error) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useResourceMutation<RoleOperation, Role | void>('roles', {
    canMutate: (actor, operation) => operation.kind === 'delete' ? canManageRole(actor, operation.record, 'delete')
      : canSaveRole(actor, operation.values, operation.kind === 'update' ? operation.record : undefined),
    mutationFn: (api, operation, actor) => {
      const generation = cacheSessionGeneration(client);
      return executeAuthorizedRoleOperation(api, actor, operation, () => isCurrentMutation(client, scope, generation));
    }, onSuccess, onError,
  });
}
