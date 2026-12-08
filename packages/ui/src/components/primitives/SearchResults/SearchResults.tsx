import { Link } from 'react-router-dom';
import styles from './SearchResults.module.css';
import type { SearchResultsProps } from './component.types';

export function SearchResults({
  items,
  listAriaLabel = 'Results',
  statusMessage,
  emptyTitle = 'No results found',
  emptyDescription,
  emptyAction,
  headingLevel = 2,
  className,
  ...rest
}: SearchResultsProps) {
  const HeadingTag = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <section
      {...rest}
      aria-label={rest['aria-label'] ?? listAriaLabel}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {statusMessage ? (
        <p className={styles.status} role="status" aria-live="polite">
          {statusMessage}
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className={styles.empty}>
          <HeadingTag className={styles.emptyTitle}>{emptyTitle}</HeadingTag>
          {emptyDescription ? (
            <p className={styles.emptyDescription}>{emptyDescription}</p>
          ) : null}
          {emptyAction ? <div className={styles.emptyAction}>{emptyAction}</div> : null}
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item}>
              <article className={styles.article}>
                <HeadingTag className={styles.title}>
                  <Link className={styles.titleLink} to={item.to}>
                    {item.title}
                  </Link>
                </HeadingTag>

                {item.dateLabel || item.category ? (
                  <div className={styles.meta}>
                    {item.dateLabel && item.dateTime ? (
                      <time className={styles.date} dateTime={item.dateTime}>
                        {item.dateLabel}
                      </time>
                    ) : item.dateLabel ? (
                      <span className={styles.date}>{item.dateLabel}</span>
                    ) : null}

                    {item.category ? (
                      item.categoryTo ? (
                        <Link className={styles.categoryLink} to={item.categoryTo}>
                          {item.category}
                        </Link>
                      ) : (
                        <span className={styles.categoryText}>{item.category}</span>
                      )
                    ) : null}
                  </div>
                ) : null}

                {item.excerpt ? (
                  <p className={styles.excerpt}>{item.excerpt}</p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default SearchResults;
