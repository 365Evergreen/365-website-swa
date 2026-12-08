import { useId } from 'react';
import styles from './Hero.module.css';
import type { HeroProps } from './Hero.types';

export function Hero({
  eyebrow,
  title,
  subtitle,
  actions,
  align = 'start',
  children,
  className,
  ...props
}: HeroProps) {
  const generatedHeadingId = useId();
  const headingId = title ? generatedHeadingId : undefined;
  const labelledBy = props['aria-labelledby'] ?? headingId;

  return (
    <section
      {...props}
      aria-labelledby={labelledBy}
      data-align={align}
      className={[styles.hero, className].filter(Boolean).join(' ')}
    >
      <div className={styles.inner}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        {title ? (
          <h1 id={headingId} className={styles.title}>
            {title}
          </h1>
        ) : null}
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        {actions ? <div className={styles.actions}>{actions}</div> : null}
        {children}
      </div>
    </section>
  );
}

export default Hero;
