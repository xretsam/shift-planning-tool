import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function UsersPage() {
  return <FeaturePlaceholder title="Employees" description="The people behind your plan, together in one directory." icon="users"
    capabilities={["Search and filter the employee directory", "Manage employee details and account status", "View contracts, assignments, and roles"]} overviewPath={paths.root} />;
}
