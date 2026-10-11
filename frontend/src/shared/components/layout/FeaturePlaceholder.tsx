import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PageHeader } from './PageHeader';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { Icon, type IconName } from '../ui/Icon';

interface FeaturePlaceholderProps {
  title: string;
  description: string;
  icon: IconName;
  capabilities: string[];
  overviewPath: string;
}

export function FeaturePlaceholder({ title, description, icon, capabilities, overviewPath }: FeaturePlaceholderProps) {
  const { t } = useTranslation();
  return <>
    <PageHeader title={title} description={description} actions={<Badge>{t("common.planned")}</Badge>} />
    <Card>
      <EmptyState icon={icon} title={t("common.thisWorkspaceIsComingNext")}
        description={t("common.titleWillBeAvailableHereAsTheApplicationGrows", { title: title })}
        action={<Link className="button button--secondary button--md" to={overviewPath}>{t("errors.backToOverview")}<Icon name="arrow" /></Link>} />
      <div className="planned-capabilities"><h3>{t("common.whatYouLlBeAbleToDo")}</h3>
        <ul>{capabilities.map(capability => <li key={capability}><Icon name="check" size={16} />{capability}</li>)}</ul>
      </div>
    </Card>
  </>;
}
