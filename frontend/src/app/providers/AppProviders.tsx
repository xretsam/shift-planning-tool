import { I18nextProvider } from 'react-i18next';
import { i18n } from '../../shared/i18n/i18n';
import { AccountLanguageSync } from '../i18n/AccountLanguageSync';
import type { PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { AuthenticationProvider } from '../authentication/AuthenticationProvider';
import { ApiClientProvider } from '../../shared/api/ApiClientProvider';
import type { AppServices } from '../services/createAppServices';

export function AppProviders({ services, children }: PropsWithChildren<{ services: AppServices }>) {
  return <I18nextProvider i18n={i18n}><QueryClientProvider client={queryClient}>
    <AuthenticationProvider client={services.authentication}>
      <ApiClientProvider client={services.api}><AccountLanguageSync />{children}</ApiClientProvider>
    </AuthenticationProvider>
  </QueryClientProvider></I18nextProvider>;
}
