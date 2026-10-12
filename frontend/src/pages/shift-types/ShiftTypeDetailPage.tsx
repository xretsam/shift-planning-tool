import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { hasPermission } from '../../app/session/authorization';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Badge } from '../../shared/components/ui/Badge';
import { Alert } from '../../shared/components/ui/Alert';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { ShiftTypeAppearance } from '../../features/shift-types/components/ShiftTypeAppearance';
import { ShiftTypeFormDialog } from '../../features/shift-types/components/ShiftTypeFormDialog';
import { ShiftTypeActionDialog } from '../../features/shift-types/components/ShiftTypeActionDialog';
import { canManageShiftType, shiftTypeWindow } from '../../features/shift-types/model/shiftTypes';

export function ShiftTypeDetailPage() {
  const { t } = useTranslation();
  const id = routeId(useParams().shiftTypeId);
  const query = useResourceDetail('shift-types', id ?? 0);
  const account = useCurrentUser();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<'activate' | 'deactivate' | 'delete' | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const record = query.data;
  const window = shiftTypeWindow(record.startTime, record.durationMinutes);
  const editable = canManageShiftType(account.data, record);
  return <>
    <PageHeader eyebrow={t('navigation.shiftTypes')} title={record.name ?? t('admin.shiftType')} description={record.departmentName}
      actions={<Link className="button button--secondary button--md" to={paths.shiftTypes}>{t('shiftTypes.backToList')}</Link>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="resource-section"><div className="resource-heading"><ShiftTypeAppearance name={record.name} colorCode={record.colorCode} />
      <Badge tone={record.active ? 'success' : 'neutral'}>{t(record.active ? 'admin.active' : 'employees.inactive')}</Badge></div>
      <dl className="resource-details"><div><dt>{t('admin.department')}</dt><dd>{record.departmentId && hasPermission(account.data, 'DEPARTMENT_VIEW') ? <Link className="resource-link" to={paths.departmentDetail(record.departmentId)}>{record.departmentName}</Link> : displayValue(record.departmentName)}</dd></div>
        <div><dt>{t('admin.description')}</dt><dd>{displayValue(record.description)}</dd></div>
        <div><dt>{t('shiftTypes.startUtc')}</dt><dd>{displayValue(record.startTime)}</dd></div>
        <div><dt>{t('admin.durationInMinutes')}</dt><dd>{displayValue(record.durationMinutes)}</dd></div>
        <div><dt>{t('admin.colorCode')}</dt><dd>{displayValue(record.colorCode)}</dd></div>
      </dl>
      {window && <p className="resource-description">{t(window.nextDay ? 'shiftTypes.windowNextDay' : 'shiftTypes.windowSameDay', { start: record.startTime, end: window.endTime })}</p>}
      {editable && <div className="resource-actions"><Button variant="secondary" onClick={() => { setSuccess(null); setEditing(true); }}>{t('admin.editRecord')}</Button>
        <Button variant="secondary" onClick={() => setAction(record.active ? 'deactivate' : 'activate')}>{t(record.active ? 'shiftTypes.deactivateAction' : 'shiftTypes.activateAction')}</Button>
        <Button variant="ghost" onClick={() => setAction('delete')}>{t('departments.deleteAction')}</Button></div>}
    </Card>
    {editing && <ShiftTypeFormDialog record={record} onClose={() => setEditing(false)} onSaved={() => setSuccess(t('shiftTypes.saved'))} />}
    {action && <ShiftTypeActionDialog record={record} action={action} onClose={() => setAction(null)} onSaved={() => {
      if (action === 'delete') navigate(paths.shiftTypes); else setSuccess(t('shiftTypes.statusUpdated'));
    }} />}
  </>;
}
