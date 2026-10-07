import { Link } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';

export function NotFoundPage() {
  return <><PageHeader eyebrow="404" title="Page not found" />
    <Card><EmptyState title="We couldn’t find that page" description="The address may have changed. Return to your workspace to continue."
      action={<Link className="button button--primary button--md" to={paths.root}>Back to overview</Link>} /></Card>
  </>;
}
