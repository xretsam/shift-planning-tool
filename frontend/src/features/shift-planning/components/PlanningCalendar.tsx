import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { paths } from '../../../app/router/paths';
import { Card } from '../../../shared/components/ui/Card';
import { Button } from '../../../shared/components/ui/Button';
import { ShiftTypeAppearance } from '../../shift-types/components/ShiftTypeAppearance';
import { utcToday, type Shift } from '../model/planning';
import { ShiftStatus } from './ShiftSummary';

export function PlanningCalendar({ anchor, days, rows, canCreate, onCreate }: { anchor: string; days: string[]; rows: Shift[]; canCreate: boolean; onCreate: (date: string) => void }) {
  const { t, i18n } = useTranslation();
  const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: 'short', timeZone: 'UTC' });
  const dateLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'full', timeZone: 'UTC' });
  const today = utcToday();
  const byDay = new Map<string, Shift[]>();
  for (const row of rows) if (row.date) byDay.set(row.date, [...byDay.get(row.date) ?? [], row]);
  return <Card className="planning-calendar"><div className="planning-calendar__scroll" role="region" aria-label={t('planning.calendar')} tabIndex={0}>
    <div className="planning-calendar__weekdays">{days.slice(0, 7).map(day => <span key={day}>{weekday.format(new Date(`${day}T00:00:00Z`))}</span>)}</div>
    <div className="planning-calendar__days">{days.map(day => <section key={day} className={`planning-day ${day.slice(0, 7) !== anchor.slice(0, 7) ? 'planning-day--outside' : ''} ${day === today ? 'planning-day--today' : ''}`} aria-label={dateLabel.format(new Date(`${day}T00:00:00Z`))}>
      <div className="planning-day__heading"><time dateTime={day} aria-current={day === today ? 'date' : undefined}>{Number(day.slice(-2))}</time>
        {canCreate && <Button variant="ghost" size="sm" aria-label={t('planning.createOnDate', { date: day })} onClick={() => onCreate(day)}>{t('planning.add')}</Button>}</div>
      {(byDay.get(day) ?? []).map(row => <Link key={row.id} className="planning-calendar__shift" to={paths.shiftDetail(row.id!)}>
        <ShiftTypeAppearance name={row.shiftTypeName} colorCode={row.colorCode} /><span>{row.departmentName}</span>
        <span>{t('planning.calendarTime', { start: row.startTime?.slice(0, 5), end: row.endDateTime?.slice(11, 16), nextDay: row.endDateTime?.slice(0, 10) !== row.date ? t('planning.nextDay') : '' })}</span>
        <span>{t('planning.workers', { count: row.requiredWorkers ?? 0 })}</span><ShiftStatus status={row.status} />
      </Link>)}
    </section>)}</div>
  </div></Card>;
}
