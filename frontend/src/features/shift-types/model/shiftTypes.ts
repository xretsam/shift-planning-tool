import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { hasPermission } from '../../../app/session/authorization.ts';
import { listState, routeId } from '../../../shared/api/listState.ts';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import '../../../shared/i18n/validation.ts';

export type ShiftType = components['schemas']['ShiftTypeResponse'];
type Actor = components['schemas']['UserResponse'];
const wallTime = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
export const shiftTypeSchema = z.object({
  departmentId: z.number().int().positive('admin.chooseADepartment'),
  name: z.string().trim().min(1, 'shiftTypes.nameRequired').max(100),
  description: z.string().trim().max(255), colorCode: z.string().trim().max(20),
  startTime: z.string().regex(wallTime, 'admin.enterAValidStartTime'),
  durationMinutes: z.number().int().min(1).max(1440), active: z.boolean(),
});
export type ShiftTypeValues = z.infer<typeof shiftTypeSchema>;
export function globalShiftTypeView(actor: Actor | undefined) {
  return hasPermission(actor, 'SYSTEM_ADMIN') || hasPermission(actor, 'SHIFT_VIEW_ALL');
}
export function canViewShiftTypeDepartment(actor: Actor | undefined, departmentId?: number) {
  return hasPermission(actor, 'SHIFT_VIEW') && (globalShiftTypeView(actor)
    || (typeof actor?.departmentId === 'number' && (departmentId === undefined || actor.departmentId === departmentId)));
}
export function canManageShiftTypes(actor: Actor | undefined, departmentId?: number) {
  return hasPermission(actor, 'SHIFT_VIEW') && hasPermission(actor, 'SHIFT_EDIT')
    && (hasPermission(actor, 'SYSTEM_ADMIN') || hasPermission(actor, 'SHIFT_EDIT_ALL')
      || (typeof actor?.departmentId === 'number' && (departmentId === undefined || actor.departmentId === departmentId)));
}
export function canCreateShiftType(actor: Actor | undefined, departmentId?: number) {
  return canManageShiftTypes(actor, departmentId) && canViewShiftTypeDepartment(actor, departmentId);
}
export function canManageShiftType(actor: Actor | undefined, record: ShiftType) {
  return Number.isSafeInteger(record.id) && record.id! > 0 && Number.isSafeInteger(record.departmentId) && record.departmentId! > 0
    && canManageShiftTypes(actor, record.departmentId);
}
export function shiftTypeDefaults(record?: ShiftType, departmentId?: number): ShiftTypeValues {
  return { departmentId: record?.departmentId ?? departmentId ?? NaN, name: record?.name ?? '', description: record?.description ?? '',
    colorCode: record?.colorCode ?? '', startTime: record?.startTime ?? '08:00', durationMinutes: record?.durationMinutes ?? 480, active: record?.active ?? true };
}
function canonicalTime(value: string | undefined) { return value?.length === 5 ? `${value}:00` : value; }
export function shiftTypeUpdate(record: ShiftType, values: ShiftTypeValues): components['schemas']['UpdateShiftTypeRequest'] {
  const { departmentId: _departmentId, active: _active, ...editable } = values;
  return Object.fromEntries(Object.entries(editable).filter(([key, value]) => key === 'startTime'
    ? canonicalTime(value as string) !== canonicalTime(record.startTime)
    : value !== (record[key as keyof ShiftType] ?? '')));
}
export function shiftTypeListRequest(params: URLSearchParams): ResourceListRequest<'shift-types'> {
  const active = params.get('active');
  return { ...listState(params), departmentId: routeId(params.get('departmentId') ?? undefined), name: params.get('name')?.trim() || undefined,
    active: active === 'true' ? true : active === 'false' ? false : undefined, sort: ['name,asc', 'id,asc'] };
}
export function shiftTypeWindow(startTime: string | undefined, durationMinutes: number | undefined) {
  if (!startTime || !wallTime.test(startTime) || !Number.isInteger(durationMinutes) || durationMinutes! < 1 || durationMinutes! > 1440) return undefined;
  const [hours, minutes, seconds = 0] = startTime.split(':').map(Number);
  const end = hours * 3600 + minutes * 60 + seconds + durationMinutes! * 60;
  const wrapped = end % 86400;
  const parts = [Math.floor(wrapped / 3600), Math.floor(wrapped % 3600 / 60)];
  if (wrapped % 60) parts.push(wrapped % 60);
  return { endTime: parts.map(part => String(part).padStart(2, '0')).join(':'), nextDay: end >= 86400 };
}
export function shiftTypeError(error: unknown) {
  if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') return translate('shiftTypes.duplicateName');
  if (error instanceof ApiError && error.errorCode === 'VALIDATION_ERROR' && !Object.keys(error.validationErrors).length) return error.message;
  return errorMessage(error);
}
