import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Badge } from '../../shared/components/ui/Badge';
import { Alert } from '../../shared/components/ui/Alert';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue, valueLabel } from '../../shared/i18n/messages';
import { canManageRole } from '../../features/roles/model/roles';
import { RoleFormDialog } from '../../features/roles/components/RoleFormDialog';
import { RoleDeleteDialog } from '../../features/roles/components/RoleDeleteDialog';
import '../../features/roles/styles.css';

export function RoleDetailPage() {
  const { t } = useTranslation();
  const id = routeId(useParams().roleId);
  const query = useResourceDetail('roles', id ?? 0);
  const account = useCurrentUser();
  const navigate = useNavigate();
  const [action, setAction] = useState<'edit' | 'delete' | null>(null);
  const [saved, setSaved] = useState(false);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const role = query.data;
  return <>
    <PageHeader eyebrow={t('navigation.rolesPermissions')} title={role.name ?? t('admin.role')} description={role.description}
      actions={<Link className="button button--secondary button--md" to={paths.roles}>{t('roles.backToList')}</Link>} />
    {saved && <Alert tone="success">{t('roles.saved')}</Alert>}
    <Card className="resource-section">
      <Badge tone="neutral">{t(role.systemManaged ? 'roles.builtIn' : 'roles.custom')}</Badge>
      {role.systemManaged && <p className="resource-description">{t('roles.protectedHint')}</p>}
      <dl className="resource-details"><div><dt>{t('admin.managementLevel')}</dt><dd>{displayValue(role.managementLevel)}</dd></div>
        <div><dt>{t('admin.maximumAssignableLevel')}</dt><dd>{displayValue(role.maxAssignableRoleLevel)}</dd></div></dl>
      <h3>{t('admin.permissions')}</h3><div className="resource-badges">{role.permissions?.map(permission => <Badge key={permission} tone="neutral">{valueLabel(permission)}</Badge>)}</div>
      <p className="resource-description">{t('roles.assignmentLocation')}</p>
      <div className="resource-actions">
        {canManageRole(account.data, role, 'edit') && <Button variant="secondary" onClick={() => { setSaved(false); setAction('edit'); }}>{t('admin.editRecord')}</Button>}
        {canManageRole(account.data, role, 'delete') && <Button variant="ghost" onClick={() => setAction('delete')}>{t('departments.deleteAction')}</Button>}
      </div>
    </Card>
    {action === 'edit' && <RoleFormDialog record={role} onClose={() => setAction(null)} onSaved={() => setSaved(true)} />}
    {action === 'delete' && <RoleDeleteDialog record={role} onClose={() => setAction(null)} onDeleted={() => navigate(paths.roles)} />}
  </>;
}
