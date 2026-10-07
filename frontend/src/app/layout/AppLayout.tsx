import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthentication } from '../authentication/useAuthentication';
import { paths } from '../router/paths';
import { navigationGroups } from '../router/navigation';
import { Header } from '../../shared/components/layout/Header';
import { Sidebar } from '../../shared/components/layout/Sidebar';
import { Alert } from '../../shared/components/ui/Alert';
import { useCurrentUser } from '../session/useCurrentUser';

export function AppLayout() {
  const { identity, logout } = useAuthentication();
  const account = useCurrentUser();
  const visibleNavigation = navigationGroups.map(group => ({ ...group,
    items: group.items.filter(item => item.path !== paths.adminData || account.isAdmin),
  })).filter(group => group.items.length > 0);
  const queryClient = useQueryClient();
  const location = useLocation();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const title = navigationGroups.flatMap(group => group.items).find(item => item.path === location.pathname)?.label ?? 'Page not found';

  useEffect(() => {
    document.title = `${title} · Shift Planning`;
    drawerRef.current?.close();
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname, title]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 960px)');
    const closeOnDesktop = () => { if (media.matches) drawerRef.current?.close(); };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  async function handleLogout() {
    setSigningOut(true);
    setLogoutError(null);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await logout({ redirectUri: `${window.location.origin}${paths.login}` });
    } catch {
      setLogoutError('We couldn’t sign you out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="desktop-sidebar"><Sidebar groups={visibleNavigation} homePath={paths.root} /></aside>
    <dialog id="mobile-navigation" ref={drawerRef} className="navigation-drawer" aria-label="Navigation"
      onClick={event => { if (event.target === event.currentTarget) drawerRef.current?.close(); }}>
      <div className="navigation-drawer__content"><Sidebar groups={visibleNavigation} homePath={paths.root}
        onNavigate={() => drawerRef.current?.close()} onClose={() => drawerRef.current?.close()} /></div>
    </dialog>
    <div className="app-shell__workspace">
      <Header title={title} displayName={account.data?.fullName || identity?.username || identity?.email || 'Your account'} signingOut={signingOut}
        onMenu={() => drawerRef.current?.showModal()} onLogout={() => { void handleLogout(); }} />
      <main id="main-content" ref={mainRef} className="main-content" tabIndex={-1}>
        {logoutError && <Alert tone="error">{logoutError}</Alert>}
        <Outlet />
      </main>
    </div>
  </div>;
}
