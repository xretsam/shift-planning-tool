import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../shared/components/ui/Card';
import { Icon } from '../../../shared/components/ui/Icon';
import { overviewGroups } from '../model/overview';
import type { Actor } from '../../shift-planning/model/planning';

export function OverviewShortcuts({ actor }: { actor: Actor }) {
  const { t } = useTranslation();
  return <section className="overview-section" aria-labelledby="overview-shortcuts-title">
    <div className="section-heading"><h2 id="overview-shortcuts-title">{t('overview.everythingHasItsPlace')}</h2><span>{t('overview.exploreYourWorkspace')}</span></div>
    <div className="area-grid overview-shortcuts">{overviewGroups(actor).map(group => <Card className="area-card" key={group.title}>
      <span className="area-card__icon"><Icon name={group.icon} size={24} /></span>
      <h3>{t(group.title)}</h3><p>{t(group.description)}</p>
      <ul>{group.links.map(link => <li key={link.path}><Link to={link.path}>{t(link.label)}<Icon name="arrow" size={17} /></Link></li>)}</ul>
    </Card>)}</div>
  </section>;
}
