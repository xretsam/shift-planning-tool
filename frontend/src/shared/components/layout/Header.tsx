import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Link } from 'react-router-dom';

interface HeaderProps {
  title: string;
  displayName: string;
  profilePath: string;
  notificationsPath: string;
  signingOut: boolean;
  onMenu: () => void;
  onLogout: () => void;
}

export function Header({ title, displayName, profilePath, notificationsPath, signingOut, onMenu, onLogout }: HeaderProps) {
  const { t } = useTranslation();
  const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <header className="header">
    <div className="header__location">
      <Button variant="ghost" size="sm" className="mobile-menu-button" onClick={onMenu}
        aria-label={t("navigation.openNavigation")} aria-haspopup="dialog" aria-controls="mobile-navigation"><Icon name="menu" /></Button>
      <span className="header__workspace">{t("navigation.workspace")}</span><span className="header__divider">/</span>
      <span className="header__title">{title}</span>
    </div>
    <div className="header__account">
      <Link to={notificationsPath} className="button button--ghost button--sm" aria-label={t('navigation.notifications')} title={t('navigation.notifications')}><Icon name="bell" size={18} /></Link>
      <Link to={profilePath} className="header__profile" aria-label={t("navigation.myProfileDisplayname", { displayName: displayName })}>
        <span className="avatar" aria-hidden="true">{initials || t('common.fallbackInitial')}</span>
        <span className="header__name" title={displayName}>{displayName}</span>
      </Link>
      <Button variant="ghost" size="sm" onClick={onLogout} loading={signingOut} aria-label={t("common.signOut")}>
        {!signingOut && <Icon name="logout" size={18} />}<span className="sign-out-label">{t("common.signOut")}</span>
      </Button>
    </div>
  </header>;
}
