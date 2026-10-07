import { useLocation } from 'react-router-dom';
import { paths } from '../app/router/paths';
import { FeaturePlaceholder } from '../shared/components/layout/FeaturePlaceholder';
import type { IconName } from '../shared/components/ui/Icon';

const sections: Record<string, { title: string; description: string; icon: IconName; capabilities: string[] }> = {
  [paths.schedule]: { title: 'My schedule', description: 'Your assignments and the week ahead, in one place.', icon: 'calendar',
    capabilities: ['View your personal calendar and assignments', 'See shift details and timing', 'Decline an upcoming assignment'] },
  [paths.notifications]: { title: 'Notifications', description: 'Stay up to date with changes to your assignments.', icon: 'bell',
    capabilities: ['Read assignment and cancellation updates', 'Mark notifications as read', 'Open the related shift or assignment'] },
  [paths.shiftTypes]: { title: 'Shift types', description: 'Define the working patterns your departments use.', icon: 'clock',
    capabilities: ['Set start times, durations, and colors', 'Manage shift types for each department', 'Activate or deactivate shift types'] },
  [paths.roles]: { title: 'Roles & permissions', description: 'Give each person the right access to your workspace.', icon: 'shield',
    capabilities: ['View roles and their permissions', 'Manage custom roles', 'Set role management and assignment limits'] },
  [paths.audit]: { title: 'Audit history', description: 'Follow activity and changes across your organization.', icon: 'history',
    capabilities: ['Browse the activity log', 'See who made each change and when', 'Open individual activity details'] },
  [paths.profile]: { title: 'My profile', description: 'Your account and workspace preferences.', icon: 'user',
    capabilities: ['View your profile, department, and roles', 'Set your preferred language', 'View your contracts'] },
};

export function PlannedPage() {
  const { pathname } = useLocation();
  const section = sections[pathname];
  if (!section) return null;
  return <FeaturePlaceholder {...section} overviewPath={paths.root} />;
}
