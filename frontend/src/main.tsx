import { translate as t } from './shared/i18n/i18n.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { StartupFailure } from './pages/errors/StartupFailure';

import {
  createAppServices,
} from './app/services/createAppServices';

document.documentElement.lang = 'en';
document.title = t('common.brand');

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error(t("common.rootElementWasNotFound"));
const root = createRoot(rootElement);

async function bootstrap(): Promise<void> {
  root.render(<main className="auth-page"><div className="auth-card card" role="status">
    <h1>{t("common.startingYourSession")}</h1><p>{t("common.connectingToYourWorkspace")}</p>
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
    t("common.applicationBootstrapFailed"),
    error,
  );

  root.render(<StartupFailure />);
});
