import { useCallback, useEffect, useState } from "react";
import {
  deleteSource,
  getCurrentUser,
  getSources,
  isAdmin,
  saveSource,
  type ContentSource,
} from "../../services/sourcesService";
import styles from "./SourcesAdmin.module.css";

interface DraftSource {
  key: string;
  displayName: string;
  driveName: string;
  rootPath: string;
  enabled: boolean;
}

const EMPTY_SOURCE: DraftSource = {
  key: "",
  displayName: "",
  driveName: "Documents",
  rootPath: "",
  enabled: true,
};

function toDraft(source: ContentSource): DraftSource {
  return {
    key: source.key,
    displayName: source.displayName,
    driveName: source.driveName,
    rootPath: source.rootPath,
    enabled: source.enabled,
  };
}

export function SourcesAdmin() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [sources, setSources] = useState<ContentSource[]>([]);
  const [draft, setDraft] = useState<DraftSource | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setAllowed(isAdmin(user));
      })
      .catch(() => {
        if (active) setAllowed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    getSources()
      .then((available) => setSources(available))
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "Unable to load content sources")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (allowed) refresh();
  }, [allowed, refresh]);

  function beginEdit(source: ContentSource) {
    setDraft(toDraft(source));
    setIsNew(false);
    setMessage(null);
    setError(null);
  }

  function beginAdd() {
    setDraft({ ...EMPTY_SOURCE });
    setIsNew(true);
    setMessage(null);
    setError(null);
  }

  async function handleSave() {
    if (!draft) return;
    setError(null);
    setMessage(null);
    try {
      const next = await saveSource({
        key: draft.key.trim(),
        displayName: draft.displayName.trim(),
        driveName: draft.driveName.trim(),
        rootPath: draft.rootPath.trim(),
        enabled: draft.enabled,
      });
      setSources(next);
      setDraft(null);
      setMessage(`Saved content source "${draft.key}".`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to save the content source");
    }
  }

  async function handleDelete(key: string) {
    setError(null);
    setMessage(null);
    try {
      const next = await deleteSource(key);
      setSources(next);
      setDraft(null);
      setMessage(`Deleted content source "${key}".`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to delete the content source");
    }
  }

  if (allowed === null) {
    return <main className={styles.main}><div className={styles.loading} role="status">Checking permissions…</div></main>;
  }

  if (!allowed) {
    return (
      <main className={styles.main}>
        <p className={styles.lead} role="alert">
          Managing content sources requires the <code>admin</code> role. Ask a tenant admin to assign it.
        </p>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <div className={styles.headingRow}>
        <div>
          <p className={styles.eyebrow}>Administration</p>
          <h1>Content sources</h1>
          <p className={styles.lead}>
            Each source maps a SharePoint document library and root folder to a catalogue of drafts.
          </p>
        </div>
        <button className={styles.secondaryButton} type="button" onClick={beginAdd} disabled={draft !== null}>
          Add source
        </button>
      </div>

      {error && <div className={styles.error} role="alert">{error}</div>}
      {message && <p className={styles.saved} role="status">{message}</p>}

      {loading ? (
        <div className={styles.loading} role="status">Loading content sources…</div>
      ) : (
        <div className={styles.tableWrapper}>
          <table>
            <thead>
              <tr><th>Key</th><th>Display name</th><th>Library</th><th>Root folder</th><th>Status</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {sources.map((source) => (
                <tr key={source.key}>
                  <td><code>{source.key}</code></td>
                  <td>{source.displayName}</td>
                  <td>{source.driveName}</td>
                  <td>{source.rootPath || "Library root"}</td>
                  <td><span className={source.enabled ? styles.enabled : styles.disabled}>{source.enabled ? "Enabled" : "Disabled"}</span></td>
                  <td>
                    <button type="button" onClick={() => beginEdit(source)}>Edit</button>
                    <button type="button" onClick={() => void handleDelete(source.key)}>Delete</button>
                  </td>
                </tr>
              ))}
              {sources.length === 0 && (
                <tr><td colSpan={6}>No content sources configured yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {draft && (
        <form
          className={styles.editor}
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
        >
          <h2>{isNew ? "Add content source" : `Edit ${draft.key}`}</h2>
          <label>
            <span>Key (URL identifier, immutable after save)</span>
            <input
              value={draft.key}
              onChange={(event) => setDraft({ ...draft, key: event.target.value })}
              disabled={!isNew}
              required
              pattern="[A-Za-z0-9_-]{1,64}"
              placeholder="posts"
            />
          </label>
          <label>
            <span>Display name</span>
            <input
              value={draft.displayName}
              onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
              required
              maxLength={100}
              placeholder="Posts"
            />
          </label>
          <label>
            <span>Document library name</span>
            <input
              value={draft.driveName}
              onChange={(event) => setDraft({ ...draft, driveName: event.target.value })}
              required
              maxLength={100}
              placeholder="Posts"
            />
          </label>
          <label>
            <span>Root folder in the library (blank for the library root)</span>
            <input
              value={draft.rootPath}
              onChange={(event) => setDraft({ ...draft, rootPath: event.target.value })}
              placeholder="posts"
            />
          </label>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
            />
            <span>Enabled</span>
          </label>
          <div className={styles.editorActions}>
            <button type="submit" className={styles.primaryButton}>Save</button>
            <button type="button" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}
    </main>
  );
}
