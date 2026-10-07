import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '../ui/Icon';
import { Button } from '../ui/Button';

export interface NavigationItem { label: string; path: string; icon: IconName; }
export interface NavigationGroup { label: string; items: NavigationItem[]; }

interface SidebarProps {
  groups: NavigationGroup[];
  homePath: string;
  onNavigate?: () => void;
  onClose?: () => void;
}

export function Sidebar({ groups, homePath, onNavigate, onClose }: SidebarProps) {
  return <div className="sidebar">
    <div className="sidebar__brand-row">
      <NavLink to={homePath} className="brand" onClick={onNavigate} aria-label="Shift Planning overview">
        <span className="brand__mark"><Icon name="calendar" size={23} /></span>
        <span>Shift Planning<span className="brand__subtitle">TEAM WORKSPACE</span></span>
      </NavLink>
      {onClose && <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close navigation"><Icon name="close" /></Button>}
    </div>
    <nav className="sidebar__navigation" aria-label="Main navigation">
      {groups.map(group => <div className="navigation-group" key={group.label}>
        <p className="navigation-group__label">{group.label}</p>
        {group.items.map(item => <NavLink key={item.path} to={item.path} end onClick={onNavigate}
          className={({ isActive }) => `navigation-link${isActive ? ' navigation-link--active' : ''}`}>
          <Icon name={item.icon} size={19} /><span>{item.label}</span>
        </NavLink>)}
      </div>)}
    </nav>
    <div className="sidebar__footer"><span className="workspace-dot" />Your team. One plan.</div>
  </div>;
}
