import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section';
  variant?: 'default' | 'subtle';
  children: ReactNode;
  title?: string;
  subtitle?: string;
}
