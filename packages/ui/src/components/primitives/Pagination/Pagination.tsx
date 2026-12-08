import { Link } from 'react-router-dom';
import styles from './Pagination.module.css';
import type { PaginationProps } from './component.types';

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-start');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-end');
  }

  tokens.push(totalPages);
  return tokens;
}

export function Pagination({
  currentPage,
  totalPages,
  ariaLabel = 'Pagination',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  getPageHref,
  onPageChange,
  className,
  ...rest
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const clampedPage = Math.min(Math.max(1, Math.floor(currentPage)), totalPages);
  const hasPrevious = clampedPage > 1;
  const hasNext = clampedPage < totalPages;
  const tokens = buildPageTokens(clampedPage, totalPages);

  function renderNavControl(
    targetPage: number,
    label: string,
    disabled: boolean,
    isCurrent = false,
  ) {
    if (disabled) {
      return (
        <span className={styles.disabled} aria-disabled="true">
          {label}
        </span>
      );
    }

    if (getPageHref) {
      return (
        <Link
          className={[styles.control, isCurrent ? styles.current : undefined]
            .filter(Boolean)
            .join(' ')}
          to={getPageHref(targetPage)}
          aria-current={isCurrent ? 'page' : undefined}
          onClick={() => onPageChange?.(targetPage)}
        >
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        className={[styles.control, isCurrent ? styles.current : undefined]
          .filter(Boolean)
          .join(' ')}
        aria-current={isCurrent ? 'page' : undefined}
        onClick={() => onPageChange?.(targetPage)}
      >
        {label}
      </button>
    );
  }

  return (
    <nav
      {...rest}
      aria-label={ariaLabel}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      <ul className={styles.list}>
        <li>
          {renderNavControl(clampedPage - 1, previousLabel, !hasPrevious)}
        </li>

        {tokens.map((token) => {
          if (typeof token !== 'number') {
            return (
              <li key={token} aria-hidden="true" className={styles.ellipsis}>
                &hellip;
              </li>
            );
          }

          return (
            <li key={token}>
              {renderNavControl(
                token,
                String(token),
                false,
                token === clampedPage,
              )}
            </li>
          );
        })}

        <li>
          {renderNavControl(clampedPage + 1, nextLabel, !hasNext)}
        </li>
      </ul>
    </nav>
  );
}

export default Pagination;
