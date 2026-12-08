import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { blockGroups, blocks, createBlock, isMediaBlock, searchBlocks } from "./blocks";
import type { BlockDrawerProps, BlockType } from "./types";
import styles from "./BlockDrawer.module.css";

const paths: Record<string, string> = {
  paragraph: "M13 21V3H9a5 5 0 0 0 0 10h4M17 3v18M6 3h14",
  list: "M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1",
  numbered: "M10 5h11M10 12h11M10 19h11M3 3h1v5M3 12q3-3 3 0l-3 3h3M3 18h3l-2 2q3 0 2 2H3",
  quote: "M4 5h6v8l-4 6H3l3-6H4ZM15 5h6v8l-4 6h-3l3-6h-2Z",
  code: "m8 5-7 7 7 7m8-14 7 7-7 7",
  divider: "M4 12h16",
  info: "M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  columns2: "M3 3h18v18H3ZM12 3v18",
  columns3: "M3 3h18v18H3ZM9 3v18M15 3v18",
  accordion: "m6 3 6 6 6-6M6 21l6-6 6 6",
  image: "M3 3h18v18H3Zm0 14 6-6 4 4 4-6 4 5M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  video: "M2 6h13v12H2Zm13 4 7-4v12l-7-4",
  audio: "M9 18V5l12-3v13M9 6l12-3M9 18a3 3 0 1 1-3-3h3M21 15a3 3 0 1 1-3-3h3",
  play: "m10 7 7 5-7 5ZM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  globe: "M2 12h20M12 2c-7 5-7 15 0 20 7-5 7-15 0-20M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
};

function BlockIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name.startsWith("heading")
        ? <><path d="M3 5v14M12 5v14M3 12h9" /><text x="15" y="18" stroke="none" fill="currentColor" fontSize="13">{name === "heading2" ? "2" : "3"}</text></>
        : <path d={paths[name]} />}
    </svg>
  );
}

export function BlockDrawer({ id, open, disabled = false, docked = false, onClose, onInsert, onUpload }: BlockDrawerProps) {
  const headingId = useId();
  const [selected, setSelected] = useState<BlockType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("url");
  const [uploading, setUploading] = useState(false);
  const uploadPending = useRef(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const selectedLabel = blocks.find((block) => block.type === selected)?.label;
  const visibleBlocks = searchBlocks(query);
  const uploadType = selected === "image" || selected === "video" || selected === "audio" ? selected : null;
  const busy = disabled || uploading;

  useEffect(() => {
    if (open) searchInput.current?.focus({ preventScroll: true });
  }, [open]);

  async function insert(type: BlockType, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || uploadPending.current) return;
    const data = new FormData(event.currentTarget);
    setError(null);
    try {
      const description = String(data.get("description") ?? "").trim();
      if (!description) throw new Error(type === "image" ? "Describe the image for alternative text." : "Enter an accessible title for this media.");
      let inserted: boolean;
      if (source === "upload" && uploadType && onUpload) {
        const file = data.get("file");
        if (!(file instanceof File) || !file.name) throw new Error(`Choose an ${uploadType} file.`);
        if (!file.type.startsWith(`${uploadType}/`)) throw new Error(`Choose a valid ${uploadType} file.`);
        uploadPending.current = true;
        setUploading(true);
        inserted = await onUpload(uploadType, file, description);
      } else {
        inserted = onInsert(createBlock(type, { url: String(data.get("url") ?? ""), description }));
      }
      if (!inserted) throw new Error("This block cannot be inserted at the current cursor position.");
      setSelected(null);
      setError(null);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to insert block.");
    } finally {
      uploadPending.current = false;
      setUploading(false);
    }
  }

  return (
    <aside id={id} hidden={!open} className={styles.drawer} data-docked={docked} aria-labelledby={headingId} onKeyDown={(event) => {
      if (event.key === "Escape") { event.stopPropagation(); if (!uploading) onClose(); }
    }}>
      <header className={styles.header}>
        <h2 id={headingId}>Blocks</h2>
        <button type="button" onClick={onClose} disabled={uploading} aria-label="Close block inserter">&times;</button>
      </header>
      <div className={styles.body}>
        <label className={styles.search}>
          <span className={styles.srOnly}>Search blocks</span>
          <input ref={searchInput} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search blocks" />
          <Search size={18} aria-hidden="true" />
        </label>
        <p className={styles.hint}>Choose a block to add to your post. Click inside a column first to add blocks there.</p>
        {blockGroups.map((group) => {
          const items = visibleBlocks.filter((block) => group.types.includes(block.type));
          if (!items.length) return null;
          return <section key={group.label} className={styles.group} aria-label={`${group.label} blocks`}>
          <h3>{group.label}</h3>
          <div className={styles.grid}>
          {items.map((block) => (
            <button key={block.type} type="button" className={styles.block} disabled={busy}
              aria-expanded={isMediaBlock(block.type) ? selected === block.type : undefined}
              onClick={(event) => {
                setError(null);
                if (isMediaBlock(block.type)) {
                  trigger.current = event.currentTarget;
                  setSource("url");
                  setSelected(block.type);
                } else if (!onInsert(createBlock(block.type))) {
                  setError("This block cannot be inserted at the current cursor position.");
                }
              }}>
              <BlockIcon name={block.icon} />
              <span>{block.label}</span>
            </button>
          ))}
          </div>
          </section>;
        })}
        {!visibleBlocks.length && <p className={styles.hint} role="status">No blocks match "{query}". Try another search.</p>}
        {selected && (
          <form key={selected} className={styles.mediaForm} aria-busy={uploading} onSubmit={(event) => void insert(selected, event)}>
            <h3>Insert {selectedLabel}</h3>
            {uploadType && onUpload && <label>Media source<select value={source} disabled={busy} onChange={(event) => setSource(event.target.value)}>
              <option value="url">HTTPS URL</option><option value="upload">Upload file</option>
            </select></label>}
            {source === "upload" && uploadType && onUpload
              ? <label>Media file<input name="file" type="file" accept={`${uploadType}/*`} required disabled={busy} /></label>
              : <label>HTTPS URL<input name="url" type="url" required autoFocus placeholder="https://" disabled={busy} /></label>}
            <label>{selected === "image" ? "Alternative text" : "Media title"}<input name="description" required disabled={busy} /></label>
            {selected === "embed" && <p>Embeds are sandboxed. Some websites do not allow embedding.</p>}
            <div className={styles.actions}>
              <button type="button" disabled={uploading} onClick={() => { setSelected(null); setError(null); trigger.current?.focus(); }}>Cancel</button>
              <button type="submit" disabled={busy}>{uploading ? "Uploading..." : source === "upload" ? "Upload and insert" : "Insert block"}</button>
            </div>
            {uploading && <p role="status">Uploading {selectedLabel?.toLowerCase()}...</p>}
          </form>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    </aside>
  );
}
