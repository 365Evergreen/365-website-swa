import type { HTMLAttributes } from 'react';

export interface NavbarItem {
  label: string;
  to: string;
  end?: boolean;
}

export interface NavbarProps extends HTMLAttributes<HTMLElement> {
  brandLabel: string;
  brandTo?: string;
  brandAriaLabel?: string;
  items: readonly NavbarItem[];
  navAriaLabel?: string;
  menuLabel?: string;
  closeLabel?: string;
}
