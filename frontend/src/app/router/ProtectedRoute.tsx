import { useTranslation } from 'react-i18next';
import {
    Navigate,
    Outlet,
    useLocation,
} from 'react-router-dom';

import {
    useAuthentication,
} from '../authentication/useAuthentication';

import { paths } from './paths';

interface LoginLocationState {
    from?: string;
}

export function ProtectedRoute() {
  const { t } = useTranslation();
    const { authenticated, signingOut } =
    useAuthentication();

    const location = useLocation();

    if (signingOut) return <main className="auth-page"><div className="auth-card card" role="status">
        <h1>{t("authentication.signingYouOut")}</h1><p>{t("authentication.closingYourSession")}</p>
    </div></main>;

    if (!authenticated) {
        const from =
            location.pathname +
                location.search +
                location.hash;

        const state: LoginLocationState = {
            from,
        };

        return (
            <Navigate
                to={paths.login}
                replace
                state={state}
            />
        );
    }

    return <Outlet />;
}
