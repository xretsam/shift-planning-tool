// src/app/providers/AppProviders.tsx

import type {
  PropsWithChildren,
} from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';

import {
  AuthenticationProvider,
} from '../authentication/AuthenticationProvider';

import {
  ApiClientProvider,
} from '../../shared/api/ApiClientProvider';

import type {
  AppServices,
} from '../services/createAppServices';

interface AppProvidersProps
  extends PropsWithChildren {

  services: AppServices;
}

export function AppProviders({
  services,
  children,
}: AppProvidersProps) {
  return (
    <AuthenticationProvider
      client={services.authentication}
    >
      <ApiClientProvider client={services.api}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </ApiClientProvider>
    </AuthenticationProvider>
  );
}
