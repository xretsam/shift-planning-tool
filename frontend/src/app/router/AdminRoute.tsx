import { Outlet } from 'react-router-dom';
import { useCurrentUser } from '../session/useCurrentUser';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Button } from '../../shared/components/ui/Button';

export function AdminRoute() {
  const account = useCurrentUser();
  if (account.isPending) return <p role="status">Checking administrator access…</p>;
  if (account.isError) return <Card><EmptyState icon="shield" title="Unable to verify access"
    description="Your application account could not be loaded. Check that the backend is available and try again."
    action={<Button onClick={() => { void account.refetch(); }}>Retry</Button>} /></Card>;
  if (!account.isAdmin) return <><PageHeader title="Administrator access required" />
    <Card><EmptyState icon="shield" title="This workspace is restricted"
      description="Only a system administrator can use the admin data viewer." /></Card></>;
  return <Outlet />;
}
