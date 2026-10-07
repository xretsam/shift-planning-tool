import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../app/router/paths';
import { PageHeader } from '../shared/components/layout/PageHeader';
import { Button } from '../shared/components/ui/Button';
import { Badge } from '../shared/components/ui/Badge';
import { Card } from '../shared/components/ui/Card';
import { Dialog } from '../shared/components/ui/Dialog';
import { Icon, type IconName } from '../shared/components/ui/Icon';

const areas: { title: string; description: string; path: string; icon: IconName; label: string }[] = [
  { title: 'Your organization', description: 'Bring departments, employees, and contracts into one place.',
    path: paths.departments, icon: 'building', label: 'Explore departments' },
  { title: 'A plan for every shift', description: 'Build your team’s schedule and see where coverage is needed.',
    path: paths.shifts, icon: 'calendar', label: 'Explore shift planning' },
  { title: 'Your week ahead', description: 'Keep your own assignments and schedule close at hand.',
    path: paths.schedule, icon: 'user', label: 'Explore my schedule' },
];

const steps = [
  { title: 'Set up your organization', description: 'Define departments and add the people who make up your team.', path: paths.departments },
  { title: 'Establish working arrangements', description: 'Add contracts and define the shift types your team uses.', path: paths.contracts },
  { title: 'Plan and assign shifts', description: 'Create shifts, publish the plan, and assign eligible employees.', path: paths.shifts },
];

export function HomePage() {
  const [guideOpen, setGuideOpen] = useState(false);
  return <>
    <PageHeader eyebrow="TEAM WORKSPACE" title="Your planning workspace"
      description="A home for your people, their shifts, and the week ahead."
      actions={<Button variant="secondary" onClick={() => setGuideOpen(true)}><Icon name="info" size={18} />Workspace guide</Button>} />
    <section className="welcome-panel" aria-labelledby="welcome-title">
      <div className="welcome-panel__copy">
        <Badge tone="success">Workspace preview</Badge>
        <h2 id="welcome-title">Good planning starts<br className="desktop-break" /> with a clear picture.</h2>
        <p>Keep your team connected through a shared plan. Your workspace is ready to explore; management and scheduling tools are coming next.</p>
        <Link to={paths.shifts} className="button button--primary button--md">Explore shift planning<Icon name="arrow" size={18} /></Link>
      </div>
      <div className="planning-illustration" aria-hidden="true">
        <div className="illustration-heading"><span className="illustration-icon"><Icon name="calendar" /></span><span>A well-planned week</span><span className="illustration-check"><Icon name="check" size={14} /></span></div>
        <div className="illustration-days">{['M', 'T', 'W', 'T', 'F'].map((day, index) => <span key={index}>{day}</span>)}</div>
        <div className="illustration-grid">{Array.from({ length: 15 }, (_, index) => <span key={index} className={`illustration-cell illustration-cell--${index % 4}`} />)}</div>
        <div className="illustration-footer"><span className="illustration-avatars"><i>AB</i><i>MK</i><i>JD</i></span><span>People and plans, together</span></div>
      </div>
    </section>
    <section className="overview-section" aria-labelledby="areas-title">
      <div className="section-heading"><h2 id="areas-title">Everything has its place</h2><span>Explore your workspace</span></div>
      <div className="area-grid">{areas.map(area => <Card className="area-card" key={area.path}>
        <span className="area-card__icon"><Icon name={area.icon} size={24} /></span>
        <h3>{area.title}</h3><p>{area.description}</p>
        <Link to={area.path}>{area.label}<Icon name="arrow" size={17} /></Link>
      </Card>)}</div>
    </section>
    <section className="overview-section" aria-labelledby="getting-started-title">
      <div className="section-heading"><h2 id="getting-started-title">Getting started</h2><Badge>Planned workflow</Badge></div>
      <Card className="getting-started"><ol>{steps.map((step, index) => <li key={step.title}>
        <span className="step-number">0{index + 1}</span><div><h3>{step.title}</h3><p>{step.description}</p></div>
        <Link to={step.path} className="step-link" aria-label={`Explore: ${step.title}`}><Icon name="arrow" /></Link>
      </li>)}</ol></Card>
    </section>
    <Dialog open={guideOpen} onClose={() => setGuideOpen(false)} title="How planning fits together"
      description="Build a shared schedule around your team’s working arrangements."
      footer={<Button onClick={() => setGuideOpen(false)}>Got it</Button>}>
      <ol className="guide-steps">{steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.description}</p></li>)}</ol>
      <p className="field-hint">Business tools are planned. For now, you can explore the workspace and its sections.</p>
    </Dialog>
  </>;
}
