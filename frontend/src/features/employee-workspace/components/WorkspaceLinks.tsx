import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { paths } from '../../../app/router/paths';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { canViewMySchedule, canViewMyContracts } from '../model/workspace';

export function WorkspaceLinks() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  return <nav className="workspace-links" aria-label={t('workspace.links')}>
    {canViewMySchedule(account.data) && <Link className="resource-link" to={paths.schedule}>{t('navigation.mySchedule')}</Link>}
    {canViewMyContracts(account.data) && <Link className="resource-link" to={paths.myContracts}>{t('workspace.myContracts')}</Link>}
    <Link className="resource-link" to={paths.profile}>{t('account.title')}</Link>
    <Link className="resource-link" to={paths.notifications}>{t('navigation.notifications')}</Link>
  </nav>;
}
