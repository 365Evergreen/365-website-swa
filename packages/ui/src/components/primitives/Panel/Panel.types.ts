import type { HTMLAttributes, ReactNode } from 'react';

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: string;
  headerActions?: ReactNode;
  children: ReactNode;
  className?: string;
}
