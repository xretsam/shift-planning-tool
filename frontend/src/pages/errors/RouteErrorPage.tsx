import { Link } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Button } from '../../shared/components/ui/Button';

export function RouteErrorPage() {
  return <><PageHeader title="Unable to open this page" />
    <Card><EmptyState title="Something went wrong" description="Reload this page to try again, or return to your workspace."
      action={<div className="record-actions"><Button onClick={() => window.location.reload()}>Reload page</Button>
        <Link to={paths.root} className="button button--secondary button--md">Back to overview</Link></div>} /></Card>
  </>;
}
