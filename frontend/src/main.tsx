import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

import {
  createAppServices,
} from './app/services/createAppServices';

async function bootstrap(): Promise<void> {
  const rootElement =
    document.getElementById('root');

  if (!rootElement) {
    throw new Error(
      'Root element was not found',
    );
  }

  const services =
    createAppServices();

  await services.authentication.initialize();

  const { App } =
    await import('./app/App');

  createRoot(rootElement).render(
    <StrictMode>
      <App services={services} />
    </StrictMode>,
  );
}
void bootstrap().catch(error => {
  console.error(
    'Application bootstrap failed',
    error,
  );

  const rootElement =
    document.getElementById('root');

  if (rootElement) {
    rootElement.textContent =
      'Application could not be started.';
  }
});
