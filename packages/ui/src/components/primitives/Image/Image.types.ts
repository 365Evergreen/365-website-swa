import type { ImgHTMLAttributes } from 'react';

export interface ImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt'> {
  src: string;
  alt: string;
  caption?: string;
  rounded?: boolean;
  figureClassName?: string;
}
