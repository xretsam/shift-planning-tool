import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { hasPermission } from '../../../app/session/authorization.ts';
import { listState, routeId } from '../../../shared/api/listState.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import type { Employee } from '../../employees/model/employees';
import '../../../shared/i18n/validation.ts';

export type Contract = components['schemas']['ContractResponse'];
export const contractTypes = ['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN'] as const;
export const contractStatuses = ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'] as const;
export const contractSchema = z.object({
  userId: z.number().int().positive('contracts.chooseEmployee'), contractType: z.enum(contractTypes),
  weeklyDays: z.number().int().min(1).max(7), weeklyHours: z.number().int().min(1).max(168),
  validFrom: z.iso.date(), validTo: z.iso.date(), status: z.enum(contractStatuses),
}).refine(values => values.validTo >= values.validFrom, { path: ['validTo'], message: 'admin.endDateMustBeOnOrAfterTheStart' });
export type ContractValues = z.infer<typeof contractSchema>;
export function canManageContracts(actor: Employee | undefined, employee?: Employee) {
  return hasPermission(actor, 'USER_VIEW') && hasPermission(actor, 'USER_EDIT')
    && (hasPermission(actor, 'SYSTEM_ADMIN') || hasPermission(actor, 'USER_EDIT_ALL')
      || (typeof actor?.departmentId === 'number' && (employee === undefined || employee.departmentId === actor.departmentId)));
}
export function contractDefaults(contract?: Contract, userId?: number): ContractValues {
  return { userId: contract?.userId ?? userId ?? NaN, contractType: contract?.contractType ?? 'FULL_TIME', weeklyDays: contract?.weeklyDays ?? 5,
    weeklyHours: contract?.weeklyHours ?? 40, validFrom: contract?.validFrom ?? '', validTo: contract?.validTo ?? '', status: contract?.status ?? 'DRAFT' };
}
export function contractUpdate(contract: Contract, values: ContractValues): components['schemas']['UpdateContractRequest'] {
  const { userId: _userId, ...editable } = values;
  return Object.fromEntries(Object.entries(editable).filter(([key, value]) => value !== contract[key as keyof Contract]));
}
export function contractListRequest(params: URLSearchParams, userId?: number, prefix = ''): ResourceListRequest<'contracts'> {
  const status = params.get(`${prefix}status`);
  const type = params.get(`${prefix}contractType`);
  return { ...listState(params, prefix), userId: userId ?? routeId(params.get(`${prefix}userId`) ?? undefined),
    status: contractStatuses.includes(status as NonNullable<Contract['status']>) ? status as Contract['status'] : undefined,
    contractType: contractTypes.includes(type as NonNullable<Contract['contractType']>) ? type as Contract['contractType'] : undefined,
    sort: ['validFrom,desc', 'id,desc'] };
}
export function contractError(error: unknown) {
  return error instanceof ApiError && error.errorCode === 'VALIDATION_ERROR' && !Object.keys(error.validationErrors).length
    ? error.message : errorMessage(error);
}
