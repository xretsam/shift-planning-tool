import type { ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath } from '../../../shared/api/pagination.ts';
import { roleSchema, canSaveRole, canManageRole, type Role, type RoleValues } from '../model/roles.ts';
import type { components } from '../../../shared/api/generated/schema';
import { resourceDetail } from '../../../shared/api/resourceApi.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { translate } from '../../../shared/i18n/i18n.ts';

export type RoleOperation = { kind: 'create'; values: RoleValues } | { kind: 'update'; record: Role; values: RoleValues } | { kind: 'delete'; record: Role };
export function executeRoleOperation(api: ApiClient, operation: RoleOperation): Promise<Role | void> {
  if (operation.kind === 'create') return api.post<Role, RoleValues>('/api/roles', roleSchema.parse(operation.values));
  const path = recordPath('roles', operation.record.id!);
  if (operation.kind === 'delete') return api.delete(path);
  return api.put<Role, RoleValues>(path, roleSchema.parse(operation.values));
}

export async function executeAuthorizedRoleOperation(api: ApiClient, actor: components['schemas']['UserResponse'], operation: RoleOperation, sessionCurrent: () => boolean) {
  const allowed = operation.kind === 'delete' ? canManageRole(actor, operation.record, 'delete')
    : canSaveRole(actor, operation.values, operation.kind === 'update' ? operation.record : undefined);
  if (!allowed || !sessionCurrent()) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
  if (operation.kind === 'create') return executeRoleOperation(api, operation);
  const current = await resourceDetail(api, 'roles', operation.record.id!);
  const stillAllowed = operation.kind === 'delete' ? canManageRole(actor, current, 'delete') : canSaveRole(actor, operation.values, current);
  if (current.id !== operation.record.id || !stillAllowed || !sessionCurrent()) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
  return executeRoleOperation(api, { ...operation, record: current });
}
