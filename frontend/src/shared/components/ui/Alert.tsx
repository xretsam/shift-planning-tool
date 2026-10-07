import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface AlertProps {
  children: ReactNode;
  tone?: 'info' | 'error' | 'success';
}

export function Alert({ children, tone = 'info' }: AlertProps) {
  return <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <Icon name={tone === 'success' ? 'check' : 'info'} /><div>{children}</div>
  </div>;
}
