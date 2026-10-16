import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = 'file', title, description, action }: EmptyStateProps) {
  return <div className="empty-state">
    <span className="empty-state__icon"><Icon name={icon} size={28} /></span>
    <h2>{title}</h2>{description && <p>{description}</p>}{action}
  </div>;
}
