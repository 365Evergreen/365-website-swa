import type { ReactNode } from 'react';
import styles from './CmsThreePaneLayout.module.css';

export interface CmsThreePaneLayoutProps {
  header: ReactNode;
  left: ReactNode;
  main: ReactNode;
  right: ReactNode;
  footer?: ReactNode;
  leftOpen?: boolean;
  rightOpen?: boolean;
  leftLabel?: string;
  rightLabel?: string;
  onCloseLeft?: () => void;
  onCloseRight?: () => void;
  className?: string;
}

export function CmsThreePaneLayout({
  header,
  left,
  main,
  right,
  footer,
  leftOpen = true,
  rightOpen = true,
  leftLabel = 'Block inserter',
  rightLabel = 'Document and block inspector',
  onCloseLeft,
  onCloseRight,
  className,
}: CmsThreePaneLayoutProps) {
  const showMobileBackdrop = (leftOpen && Boolean(onCloseLeft)) || (rightOpen && Boolean(onCloseRight));

  const handleBackdropClick = () => {
    if (leftOpen) onCloseLeft?.();
    if (rightOpen) onCloseRight?.();
  };

  return (
    <div className={[styles.layout, 'cms-layout', className].filter(Boolean).join(' ')}>
      <header className={[styles.header, 'cms-layout__header'].join(' ')}>
        {header}
      </header>

      {showMobileBackdrop ? (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close sidebar panel"
          onClick={handleBackdropClick}
        />
      ) : null}

      <aside
        aria-label={leftLabel}
        aria-hidden={!leftOpen}
        className={[
          styles.left,
          'cms-layout__left',
          !leftOpen ? styles.paneClosed : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {leftOpen ? left : null}
      </aside>

      <main className={[styles.main, 'cms-layout__main'].join(' ')}>
        {main}
      </main>

      <aside
        aria-label={rightLabel}
        aria-hidden={!rightOpen}
        className={[
          styles.right,
          'cms-layout__right',
          !rightOpen ? styles.paneClosed : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {rightOpen ? right : null}
      </aside>

      {footer ? (
        <footer className={[styles.footer, 'cms-layout__footer'].join(' ')}>
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
