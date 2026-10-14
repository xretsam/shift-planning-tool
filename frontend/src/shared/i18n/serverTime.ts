import { formatSchedulingDateTime } from './scheduling.ts';
import { translate } from './i18n.ts';

/** API LocalDateTime fields have no offset. Preserve server wall time, never infer the browser's zone. */
export function formatServerTimestamp(value: string | undefined, locale = 'en') {
  if (!value) return translate('common.emptyValue');
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return formatSchedulingDateTime(value, locale);
  const match = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?$/.exec(value);
  if (!match) return value;
  const date = new Date(`${value}Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) return value;
  const formatted = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' }).format(date);
  return translate('common.serverTimestamp', { value: formatted });
}
