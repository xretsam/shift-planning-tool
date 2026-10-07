import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';

interface HeaderProps {
  title: string;
  displayName: string;
  signingOut: boolean;
  onMenu: () => void;
  onLogout: () => void;
}

export function Header({ title, displayName, signingOut, onMenu, onLogout }: HeaderProps) {
  const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <header className="header">
    <div className="header__location">
      <Button variant="ghost" size="sm" className="mobile-menu-button" onClick={onMenu}
        aria-label="Open navigation" aria-haspopup="dialog" aria-controls="mobile-navigation"><Icon name="menu" /></Button>
      <span className="header__workspace">Workspace</span><span className="header__divider">/</span>
      <span className="header__title">{title}</span>
    </div>
    <div className="header__account">
      <span className="avatar" aria-hidden="true">{initials || 'U'}</span>
      <span className="header__name" title={displayName}>{displayName}</span>
      <Button variant="ghost" size="sm" onClick={onLogout} loading={signingOut} aria-label="Sign out">
        {!signingOut && <Icon name="logout" size={18} />}<span className="sign-out-label">Sign out</span>
      </Button>
    </div>
  </header>;
}
