import { useTranslation } from 'react-i18next';
import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuthentication } from '../authentication/useAuthentication';
import { paths } from '../router/paths';
import { visibleNavigation, navigationGroups } from '../router/navigation';
import { hasAuthorizationData } from '../router/featureAccess';
import { Button } from '../../shared/components/ui/Button';
import { Header } from '../../shared/components/layout/Header';
import { Sidebar } from '../../shared/components/layout/Sidebar';
import { Alert } from '../../shared/components/ui/Alert';
import { useCurrentUser } from '../session/useCurrentUser';
import { DevelopmentAccountSelector } from '../authentication/stub/DevelopmentAccountSelector';

export function AppLayout() {
  const { t } = useTranslation();
  const { identity, logout, signingOut, logoutError } = useAuthentication();
  const account = useCurrentUser();
  const groups = visibleNavigation(account.data);
  const location = useLocation();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const title = t(navigationGroups.flatMap(group => group.items).find(item => item.path === location.pathname
    || (item.path !== '/' && location.pathname.startsWith(`${item.path}/`)))?.label ?? 'errors.pageNotFound');

  useEffect(() => {
    document.title = t("navigation.titleShiftPlanning", { title: title });
    drawerRef.current?.close();
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname, title, t]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 960px)");
    const closeOnDesktop = () => { if (media.matches) drawerRef.current?.close(); };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  async function handleLogout() {
      await logout({ redirectUri: `${window.location.origin}${paths.login}` });
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">{t("navigation.skipToContent")}</a>
    <aside className="desktop-sidebar"><Sidebar groups={groups} homePath={paths.root} /></aside>
    <dialog id="mobile-navigation" ref={drawerRef} className="navigation-drawer" aria-label={t('navigation.navigation')}
      onClick={event => { if (event.target === event.currentTarget) drawerRef.current?.close(); }}>
      <div className="navigation-drawer__content"><Sidebar groups={groups} homePath={paths.root}
        onNavigate={() => drawerRef.current?.close()} onClose={() => drawerRef.current?.close()} /></div>
    </dialog>
    <div className="app-shell__workspace">
      <Header title={title} profilePath={paths.profile} notificationsPath={paths.notifications} displayName={account.data?.fullName || identity?.username || identity?.email || t("account.yourAccount")} signingOut={signingOut}
        onMenu={() => drawerRef.current?.showModal()} onLogout={() => { void handleLogout(); }} />
      <DevelopmentAccountSelector />
      <main id="main-content" ref={mainRef} className="main-content" tabIndex={-1}>
        {logoutError && <Alert tone="error">{logoutError}</Alert>}
        {!hasAuthorizationData(account.data) && <Alert tone="error">{t('access.missingAuthorization')}
          <Button variant="ghost" loading={account.isFetching} onClick={() => { void account.refetch(); }}>{t('common.retry')}</Button>
        </Alert>}
        <Outlet />
      </main>
    </div>
  </div>;
}
