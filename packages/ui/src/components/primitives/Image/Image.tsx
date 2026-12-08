import styles from './Image.module.css';
import type { ImageProps } from './Image.types';

export function Image({
  src,
  alt,
  caption,
  rounded = false,
  loading = 'lazy',
  decoding = 'async',
  className,
  figureClassName,
  ...rest
}: ImageProps) {
  const imageElement = (
    <img
      {...rest}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      data-rounded={rounded || undefined}
      className={[styles.image, className].filter(Boolean).join(' ')}
    />
  );

  if (caption) {
    return (
      <figure
        className={[styles.figure, figureClassName].filter(Boolean).join(' ')}
      >
        {imageElement}
        <figcaption className={styles.caption}>{caption}</figcaption>
      </figure>
    );
  }

  return imageElement;
}

export default Image;
