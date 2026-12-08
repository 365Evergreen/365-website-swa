import styles from './Card.module.css';
import type { CardProps } from './Card.types';

export function Card({
  as = 'div',
  variant = 'default',
  title,
  subtitle,
  children,
  className,
  ...props
}: CardProps) {
  const Component = as;

  return (
    <Component
      {...props}
      data-variant={variant}
      className={[styles.card, className].filter(Boolean).join(' ')}
    >
      {title ? <h3 className={styles.title}>{title}</h3> : null}
      {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      {children}
    </Component>
  );
}

export default Card;
