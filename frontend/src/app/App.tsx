import {
  RouterProvider,
} from 'react-router-dom';

import {
  AppProviders,
} from './providers/AppProviders';

import {
  router,
} from './router/router';

import type {
  AppServices,
} from './services/createAppServices';

interface AppProps {
  services: AppServices;
}

export function App({
  services,
}: AppProps) {
  return (
    <AppProviders services={services}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
