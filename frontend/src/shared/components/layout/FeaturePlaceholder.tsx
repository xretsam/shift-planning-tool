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
  return <>
    <PageHeader title={title} description={description} actions={<Badge>Planned</Badge>} />
    <Card>
      <EmptyState icon={icon} title="This workspace is coming next"
        description={`${title} will be available here as the application grows.`}
        action={<Link className="button button--secondary button--md" to={overviewPath}>Back to overview<Icon name="arrow" /></Link>} />
      <div className="planned-capabilities"><h3>What you’ll be able to do</h3>
        <ul>{capabilities.map(capability => <li key={capability}><Icon name="check" size={16} />{capability}</li>)}</ul>
      </div>
    </Card>
  </>;
}
