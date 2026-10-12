import { ApiError, type ApiClient } from '../../../shared/api/ApiClient.ts';
import { recordPath, queryPath } from '../../../shared/api/pagination.ts';
import { contractSchema, contractUpdate, type Contract, type ContractValues } from '../model/contracts.ts';
import type { Employee } from '../../employees/model/employees';
import { z } from 'zod';

export type ContractOperation = { kind: 'create'; values: ContractValues; employee: Employee }
  | { kind: 'update'; contract: Contract; values: ContractValues; employee: Employee }
  | { kind: 'delete'; contract: Contract; employee: Employee };
export function executeContractOperation(api: ApiClient, operation: ContractOperation): Promise<Contract | void> {
  if (operation.kind === 'delete') return api.delete(recordPath('contracts', operation.contract.id!));
  const values = contractSchema.parse(operation.values);
  if (values.userId !== operation.employee.id || (operation.kind === 'update' && values.userId !== operation.contract.userId)) throw new Error('access.actionDenied');
  if (operation.kind === 'create') return api.post<Contract, typeof values>('/api/contracts', values);
  const body = contractUpdate(operation.contract, values);
  if (!Object.keys(body).length) throw new Error('admin.noChanges');
  return api.patch<Contract, typeof body>(recordPath('contracts', operation.contract.id!), body);
}
export async function activeContract(api: ApiClient, userId: number, date: string, signal?: AbortSignal): Promise<Contract | null> {
  recordPath('users', userId);
  z.iso.date().parse(date);
  const path = queryPath('/api/contracts/active', { userId, date });
  try { return await api.get<Contract>(path, { signal }); }
  catch (error) { if (error instanceof ApiError && error.status === 404 && error.errorCode === 'ENTITY_NOT_FOUND') return null; throw error; }
}
