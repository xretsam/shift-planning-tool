import type { PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { AuthenticationProvider } from '../authentication/AuthenticationProvider';
import { ApiClientProvider } from '../../shared/api/ApiClientProvider';
import type { AppServices } from '../services/createAppServices';

export function AppProviders({ services, children }: PropsWithChildren<{ services: AppServices }>) {
  return <QueryClientProvider client={queryClient}>
    <AuthenticationProvider client={services.authentication}>
      <ApiClientProvider client={services.api}>{children}</ApiClientProvider>
    </AuthenticationProvider>
  </QueryClientProvider>;
}
