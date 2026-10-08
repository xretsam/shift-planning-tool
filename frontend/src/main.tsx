import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { StartupFailure } from './pages/errors/StartupFailure';

import {
  createAppServices,
} from './app/services/createAppServices';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element was not found');
const root = createRoot(rootElement);

async function bootstrap(): Promise<void> {
  root.render(<main className="auth-page"><div className="auth-card card" role="status">
    <h1>Starting your session</h1><p>Connecting to your workspace…</p>
  </div></main>);

  const services =
    createAppServices();

  await services.authentication.initialize();

  const { App } =
    await import('./app/App');

  root.render(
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

  root.render(<StartupFailure />);
});
