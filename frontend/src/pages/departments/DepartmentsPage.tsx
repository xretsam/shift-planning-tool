import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function DepartmentsPage() {
  return <FeaturePlaceholder title="Departments" description="Organize your teams and give every employee a place." icon="building"
    capabilities={["Browse and search departments", "Create and rename departments", "Manage department records"]} overviewPath={paths.root} />;
}
