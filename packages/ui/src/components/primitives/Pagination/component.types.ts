import type { HTMLAttributes } from 'react';

export interface PaginationProps extends HTMLAttributes<HTMLElement> {
  currentPage: number;
  totalPages: number;
  ariaLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  getPageHref?: (page: number) => string;
  onPageChange?: (page: number) => void;
}
