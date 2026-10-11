import { ApiError } from '../api/ApiClient.ts';
import { i18n, translate, isTranslationKey } from './i18n.ts';
import { formatSchedulingDateTime } from './scheduling.ts';

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const key = `errors.backend.${error.errorCode}`;
    if (isTranslationKey(key)) return translate(key);
    return translate('common.apiRequestFailedWithStatusStatus', { status: error.status });
  }
  if (error instanceof Error && isTranslationKey(error.message)) return translate(error.message);
  return translate('errors.requestFailed');
}

export function validationMessage(message: string): string {
  return isTranslationKey(message) ? translate(message) : message;
}

export function fieldLabel(field: string): string {
  const key = `fields.${field}`;
  return isTranslationKey(key) ? translate(key) : field;
}

export function valueLabel(value: string): string {
  const key = `values.${value}`;
  return isTranslationKey(key) ? translate(key) : value;
}

export function displayValue(value: unknown, field?: string): string {
  const enumField = ['status', 'contractType', 'roles', 'permissions', 'type', 'actionType', 'entityType'].includes(field ?? '');
  if (value == null || value === '') return translate('common.emptyValue');
  if (typeof value === 'boolean') return translate(value ? 'common.yes' : 'common.no');
  if (Array.isArray(value)) return value.map(entry => enumField ? valueLabel(String(entry)) : String(entry)).join(', ') || translate('common.emptyValue');
  if (typeof value === 'string') {
    if (['startDateTime', 'endDateTime', 'shiftStartDateTime', 'shiftEndDateTime'].includes(field ?? '')) {
      return formatSchedulingDateTime(value, i18n.resolvedLanguage);
    }
    return enumField ? valueLabel(value) : value;
  }
  if (typeof value === 'number') return field === 'id' || field?.endsWith('Id') || field === 'personnelId'
    ? String(value) : new Intl.NumberFormat(i18n.resolvedLanguage).format(value);
  return JSON.stringify(value);
}
