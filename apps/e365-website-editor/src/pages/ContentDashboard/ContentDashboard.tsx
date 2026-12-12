import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getDraftIndex } from "../../services/contentIndexService";
import { getSources, type ContentSource } from "../../services/sourcesService";
import type { ContentIndex, ContentIndexItem } from "../../types/contentIndex";
import styles from "./ContentDashboard.module.css";

function compareModifiedDescending(a: ContentIndexItem, b: ContentIndexItem): number {
  return Date.parse(b.modified) - Date.parse(a.modified);
}

function formatModified(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ContentDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sources, setSources] = useState<ContentSource[] | null>(null);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [result, setResult] = useState<ContentIndex | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    getSources()
      .then((available) => {
        if (!active) return;
        setSources(available);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setSourcesError(cause instanceof Error ? cause.message : "Unable to load content sources");
      });
    return () => {
      active = false;
    };
  }, []);

  const enabledSources = useMemo(
    () => sources?.filter((source) => source.enabled) ?? [],
    [sources],
  );

  const requestedSource = searchParams.get("source");
  const selectedSource =
    enabledSources.find((source) => source.key === requestedSource) ??
    enabledSources[0] ??
    null;

  useEffect(() => {
    if (!selectedSource) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getDraftIndex(selectedSource.key, controller.signal)
      .then(({ index }: { index: ContentIndex }) => setResult(index))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setResult(null);
        setError(cause instanceof Error ? cause.message : "Unable to load draft index");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [selectedSource?.key, refreshKey]);

  function selectSource(key: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("source", key);
      return next;
    }, { replace: true });
  }

  const categories = useMemo(() => {
    if (!result) return [];
    return Array.from(
      new Set<string>(result.posts.map((post: { category: any; }) => post.category).filter((value: any): value is string => Boolean(value))),
    ).sort((a, b) => a.localeCompare(b));
  }, [result]);

  const posts = useMemo(() => {
    if (!result) return [];
    const search = query.trim().toLocaleLowerCase();
    return result.posts
      .filter((post: ContentIndexItem) => category === "all" || post.category === category)
      .filter((post: { title: any; slug: any; category: any; status: any; id: any; }) => {
        if (!search) return true;
        return [post.title, post.slug, post.category ?? "", post.status, post.id]
          .some((value) => value.toLocaleLowerCase().includes(search));
      })
      .sort(compareModifiedDescending);
  }, [category, query, result]);

  return (
    <main className={styles.main}>
      <div className={styles.headingRow}>
        <div>
          <p className={styles.eyebrow}>Content catalogue</p>
          <h1>{selectedSource ? selectedSource.displayName : "Drafts"}</h1>
          <p className={styles.lead}>
            Browse the latest snapshot from{" "}
            <code>{selectedSource ? `${selectedSource.rootPath || "library root"}/index.json` : "the content sources"}</code>.
          </p>
        </div>
        <div>
          {enabledSources.length > 1 && (
            <select
              aria-label="Content source"
              value={selectedSource?.key ?? ""}
              onChange={(event) => selectSource(event.target.value)}
            >
              {enabledSources.map((source) => (
                <option key={source.key} value={source.key}>{source.displayName}</option>
              ))}
            </select>
          )}
          <button className={styles.secondaryButton} type="button" onClick={refresh} disabled={loading || !selectedSource}>
            {loading ? "Refreshing…" : "Refresh index"}
          </button>
        </div>
      </div>

      {sourcesError && (
        <div className={styles.error} role="alert">
          <strong>Content sources unavailable.</strong> {sourcesError}
          <button type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      {!sourcesError && sources !== null && enabledSources.length === 0 && (
        <div className={styles.empty} role="status">
          No content sources are configured yet. A site admin can add them under Content sources.
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          <strong>Index unavailable.</strong> {error}
          <button type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      {result && selectedSource && (
        <>
          <section className={styles.summary} aria-label="Index summary">
            <div><span>Indexed posts</span><strong>{result.postCount}</strong></div>
            <div><span>Generated</span><strong>{result.generatedAt}</strong></div>
            <div><span>Version</span><strong>{result.version}</strong></div>
          </section>

          {result.postCount !== result.posts.length && (
            <p className={styles.warning} role="status">
              Index metadata says {result.postCount} posts, but the payload contains {result.posts.length}.
            </p>
          )}

          <section className={styles.filters} aria-label="Filter drafts">
            <label>
              <span>Search</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, slug, ID, status…" type="search" />
            </label>
            <label>
              <span>Category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All categories</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </section>

          <div className={styles.resultCount}>{posts.length} of {result.posts.length} drafts</div>
          {posts.length === 0 ? (
            <div className={styles.empty}>No drafts match the current filters.</div>
          ) : (
            <div className={styles.tableWrapper}>
              <table>
                <thead><tr><th>Title</th><th>Status</th><th>Category</th><th>Modified</th><th aria-label="Actions" /></tr></thead>
                <tbody>
                  {posts.map((post: ContentIndexItem) => (
                    <tr key={post.id}>
                      <td><strong>{post.title}</strong><small>{post.id} · {post.slug}</small></td>
                      <td><span className={styles.status}>{post.status}</span></td>
                      <td>{post.category ?? "Uncategorised"}</td>
                      <td>{formatModified(post.modified)}</td>
                      <td><Link className={styles.editLink} to={`/edit/${encodeURIComponent(selectedSource.key)}/${encodeURIComponent(post.id)}`}>Edit</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!result && loading && selectedSource && <div className={styles.loading} role="status">Loading draft index…</div>}
    </main>
  );
}
