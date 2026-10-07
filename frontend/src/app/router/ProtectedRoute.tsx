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
    const { authenticated } =
    useAuthentication();

    const location = useLocation();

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
