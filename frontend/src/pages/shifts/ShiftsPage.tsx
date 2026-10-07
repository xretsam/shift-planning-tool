import { paths } from '../../app/router/paths';
import { FeaturePlaceholder } from '../../shared/components/layout/FeaturePlaceholder';

export function ShiftsPage() {
  return <FeaturePlaceholder title="Shift planning" description="Build a shared schedule and keep an eye on coverage." icon="calendar"
    capabilities={["Plan shifts in a calendar or list", "Publish drafts and manage staffing", "Assign employees and handle cancellations"]} overviewPath={paths.root} />;
}
