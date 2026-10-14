import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../shared/components/ui/Card';
import { paths } from '../../../app/router/paths';
import { calendarDays, utcToday, type Assignment } from '../../shift-planning/model/planning';
import { personalCalendarWindow } from '../model/workspace';
import { AssignmentStatus } from './AssignmentSummary';

export function PersonalCalendar({ anchor, rows }: { anchor: string; rows: Assignment[] }) {
  const { t, i18n } = useTranslation();
  const days = calendarDays(anchor);
  const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: 'short', timeZone: 'UTC' });
  const label = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'full', timeZone: 'UTC' });
  const today = utcToday();
  const byDay = new Map<string, Assignment[]>();
  for (const row of rows) if (row.shiftDate) byDay.set(row.shiftDate, [...byDay.get(row.shiftDate) ?? [], row]);
  return <Card className="planning-calendar"><div className="planning-calendar__scroll" role="region" aria-label={t('navigation.mySchedule')} tabIndex={0}>
    <div className="planning-calendar__weekdays">{days.slice(0, 7).map(day => <span key={day}>{weekday.format(new Date(`${day}T00:00:00Z`))}</span>)}</div>
    <div className="planning-calendar__days">{days.map(day => <section key={day} className={`planning-day ${day.slice(0, 7) !== anchor.slice(0, 7) ? 'planning-day--outside' : ''} ${day === today ? 'planning-day--today' : ''}`} aria-label={label.format(new Date(`${day}T00:00:00Z`))}>
      <div className="planning-day__heading"><time dateTime={day} aria-current={day === today ? 'date' : undefined}>{Number(day.slice(-2))}</time></div>
      {(byDay.get(day)?.length ?? 0) > 0 && <div className="personal-calendar__assignments" role="region" aria-label={label.format(new Date(`${day}T00:00:00Z`))} tabIndex={(byDay.get(day)?.length ?? 0) > 2 ? 0 : undefined}>
      {(byDay.get(day) ?? []).map(row => {
        const window = personalCalendarWindow(row);
        return <Link key={row.id} className="planning-calendar__shift personal-calendar__assignment" to={paths.myAssignmentDetail(row.id!)}>
          <strong>{row.shiftTypeName}</strong><span>{row.departmentName}</span>
          {window && <span>{t('planning.calendarTime', { start: window.start, end: window.end, nextDay: window.nextDay ? t('planning.nextDay') : '' })}</span>}
          <AssignmentStatus status={row.status} />
        </Link>;
      })}</div>}
    </section>)}</div>
  </div></Card>;
}
