import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../shared/components/ui/Dialog';
import { Button } from '../../../shared/components/ui/Button';
import { Card } from '../../../shared/components/ui/Card';
import { Icon } from '../../../shared/components/ui/Icon';
import { overviewSteps } from '../model/overview';
import type { Actor } from '../../shift-planning/model/planning';

export function OverviewGettingStarted({ actor }: { actor: Actor }) {
  const { t } = useTranslation();
  const steps = overviewSteps(actor);
  if (steps.length === 0) return null;
  return <section className="overview-section" aria-labelledby="getting-started-title">
    <div className="section-heading"><h2 id="getting-started-title">{t('overview.gettingStarted')}</h2></div>
    <Card className="getting-started"><ol>{steps.map((step, index) => <li key={step.title}>
      <span className="step-number">{t('overview.stepNumber', { number: String(index + 1).padStart(2, '0') })}</span>
      <div><h3>{t(step.title)}</h3><p>{t(step.description)}</p></div>
      <Link to={step.path} className="step-link" aria-label={t('overview.exploreTitle', { title: t(step.title) })}><Icon name="arrow" /></Link>
    </li>)}</ol></Card>
  </section>;
}
export function OverviewGuide({ actor, open, onClose }: { actor: Actor; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const steps = overviewSteps(actor);
  return <Dialog open={open} onClose={onClose} title={t('overview.workspaceGuide')} description={t('overview.guideDescription')}
    footer={<Button onClick={onClose}>{t('overview.gotIt')}</Button>}>
    <p className="overview-guide-intro">{t('overview.personalGuide')}</p>
    {steps.length > 0 && <ol className="guide-steps">{steps.map(step => <li key={step.title}><h3>{t(step.title)}</h3><p>{t(step.description)}</p></li>)}</ol>}
    <p className="field-hint">{t('overview.accessGuide')}</p>
  </Dialog>;
}
