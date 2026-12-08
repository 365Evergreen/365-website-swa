import type { HTMLAttributes, ReactNode } from 'react';

export interface HeroProps extends HTMLAttributes<HTMLElement> {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  align?: 'start' | 'center';
  children?: ReactNode;
}
