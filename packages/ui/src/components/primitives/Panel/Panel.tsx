import type { FC } from 'react';
import styles from './Panel.module.css';
import type { PanelProps } from './Panel.types';

const Panel: FC<PanelProps> = ({
  title,
  headerActions,
  children,
  className,
  ...rest
}) => {
  return (
    <section
      {...rest}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {title || headerActions ? (
        <div className={styles.header}>
          {title ? <h2 className={styles.title}>{title}</h2> : null}
          {headerActions ? <div className={styles.actions}>{headerActions}</div> : null}
        </div>
      ) : null}
      <div className={styles.body}>{children}</div>
    </section>
  );
};

export default Panel;
