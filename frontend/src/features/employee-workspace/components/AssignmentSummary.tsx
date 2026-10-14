import { useTranslation } from 'react-i18next';
import { Badge } from '../../../shared/components/ui/Badge';
import { displayValue } from '../../../shared/i18n/messages';
import type { Assignment } from '../../shift-planning/model/planning';

export function AssignmentStatus({ status }: { status: Assignment['status'] }) {
  return <Badge tone={status === 'ASSIGNED' ? 'success' : status === 'DECLINED' ? 'warning' : status === 'CANCELLED' ? 'danger' : 'neutral'}>{displayValue(status, 'status')}</Badge>;
}
export function AssignmentTiming({ record }: { record: Assignment }) {
  const { t } = useTranslation();
  return <span className="planning-timing"><span>{displayValue(record.shiftStartDateTime, 'shiftStartDateTime')}</span>
    <span>{t('planning.ends', { end: displayValue(record.shiftEndDateTime, 'shiftEndDateTime') })}</span></span>;
}
