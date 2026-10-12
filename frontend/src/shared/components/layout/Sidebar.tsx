import type { TranslationKey } from '../../i18n/i18n';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '../ui/Icon';
import { Button } from '../ui/Button';

export interface NavigationItem { label: TranslationKey; path: string; icon: IconName; }
export interface NavigationGroup { label: TranslationKey; items: NavigationItem[]; }

interface SidebarProps {
  groups: NavigationGroup[];
  homePath: string;
  onNavigate?: () => void;
  onClose?: () => void;
}

export function Sidebar({ groups, homePath, onNavigate, onClose }: SidebarProps) {
  const { t } = useTranslation();
  return <div className="sidebar">
    <div className="sidebar__brand-row">
      <NavLink to={homePath} className="brand" onClick={onNavigate} aria-label={t("navigation.shiftPlanningOverview")}>
        <span className="brand__mark"><Icon name="calendar" size={23} /></span>
        <span>{t("common.brand")}<span className="brand__subtitle">{t("common.teamWorkspace")}</span></span>
      </NavLink>
      {onClose && <Button variant="ghost" size="sm" onClick={onClose} aria-label={t("navigation.closeNavigation")}><Icon name="close" /></Button>}
    </div>
    <nav className="sidebar__navigation" aria-label={t("navigation.mainNavigation")}>
      {groups.map(group => <div className="navigation-group" key={t(group.label)}>
        <p className="navigation-group__label">{t(group.label)}</p>
        {group.items.map(item => <NavLink key={item.path} to={item.path} end={item.path === '/'} onClick={onNavigate}
          className={({ isActive }) => `navigation-link${isActive ? " navigation-link--active" : ''}`}>
          <Icon name={item.icon} size={19} /><span>{t(item.label)}</span>
        </NavLink>)}
      </div>)}
    </nav>
    <div className="sidebar__footer"><span className="workspace-dot" />{t("navigation.yourTeamOnePlan")}</div>
  </div>;
}
