import type { HTMLAttributes, ReactNode } from 'react';

export interface SearchResultItem {
  id: string;
  title: string;
  to: string;
  excerpt?: string;
  dateLabel?: string;
  dateTime?: string;
  category?: string;
  categoryTo?: string;
}

export interface SearchResultsProps extends HTMLAttributes<HTMLElement> {
  items: readonly SearchResultItem[];
  listAriaLabel?: string;
  statusMessage?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  headingLevel?: 2 | 3;
}
