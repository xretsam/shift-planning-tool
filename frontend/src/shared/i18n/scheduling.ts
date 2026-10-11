export const SCHEDULING_TIME_ZONE = 'UTC';

/** Format an instant in the scheduling timezone, independent of the browser zone.
 * Offset-free legacy strings remain raw; Date must never guess their timezone.
 */
export function formatSchedulingDateTime(value: string, locale = 'en'): string {
  if (!/T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    timeZone: SCHEDULING_TIME_ZONE,
    year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(date);
}
