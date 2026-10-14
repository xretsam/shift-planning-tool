import { useTranslation } from 'react-i18next';
import { Badge } from '../../../shared/components/ui/Badge';
import { displayValue } from '../../../shared/i18n/messages';
import type { Shift } from '../model/planning';

export function ShiftStatus({ status }: { status: Shift['status'] }) {
  return <Badge tone={status === 'FILLED' ? 'success' : status === 'OPEN' ? 'warning' : status === 'CANCELLED' ? 'danger' : 'neutral'}>{displayValue(status, 'status')}</Badge>;
}
export function ShiftTiming({ record }: { record: Shift }) {
  const { t } = useTranslation();
  return <span className="planning-timing"><span>{displayValue(record.startDateTime, 'startDateTime')}</span>
    <span>{t('planning.ends', { end: displayValue(record.endDateTime, 'endDateTime') })}</span></span>;
}
