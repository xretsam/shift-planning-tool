import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function ContractsPage() {
  return <FeaturePlaceholder title="Contracts" description="Keep working arrangements clear and up to date." icon="file"
    capabilities={["View contract history and active contracts", "Manage working hours and validity dates", "Update contract types and statuses"]} overviewPath={paths.root} />;
}
