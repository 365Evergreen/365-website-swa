import { useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { SettingsDrawerProps } from "./types";
import styles from "./SettingsDrawer.module.css";

export function SettingsDrawer({ id, open, post, disabled = false, docked = false, onChange, onUpload, onClose }: SettingsDrawerProps) {
  const headingId = useId();
  const helpId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const status = typeof post.status === "string" ? post.status : "Draft";

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const filename = await onUpload(file);
      onChange({ featuredImage: filename });
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to upload image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <aside id={id} hidden={!open} className={styles.drawer} data-docked={docked} aria-labelledby={headingId} onKeyDown={(event) => {
      if (event.key === "Escape") { event.stopPropagation(); onClose(); }
    }}>
      <header className={styles.header}>
        <h2 id={headingId}>{docked ? "Post" : "Post Settings"}</h2>
        <button type="button" onClick={onClose} aria-label="Close post settings">&times;</button>
      </header>
      <div className={styles.body}>
        <p className={styles.identity}>Post {post.postId}</p>
        <fieldset disabled={disabled || uploading} className={styles.fields}>
          {!docked && <label><span>Title</span><input value={post.title} onChange={(event) => onChange({ title: event.target.value })} /></label>}
          <label><span>Slug</span><input value={post.slug} onChange={(event) => onChange({ slug: event.target.value })} placeholder="auto-generated-from-title" aria-describedby={helpId} /></label>
          <p id={helpId} className={styles.help}>Leave empty to auto-generate from title when saving.</p>
          <label><span>Excerpt</span><textarea rows={4} value={typeof post.excerpt === "string" ? post.excerpt : ""} onChange={(event) => onChange({ excerpt: event.target.value })} placeholder="Short summary shown in the post list" /></label>
          <label><span>Cover Image</span><input value={post.featuredImage ?? ""} onChange={(event) => onChange({ featuredImage: event.target.value || null })} placeholder="Image URL or stored filename" /></label>
          <input ref={fileInput} className={styles.fileInput} type="file" accept="image/*" aria-label="Upload cover image" onChange={(event) => void upload(event)} />
          <button type="button" className={styles.upload} onClick={() => fileInput.current?.click()}>{uploading ? "Uploading image..." : "Upload Image"}</button>
          <label><span>Status</span><select value={status} onChange={(event) => onChange({ status: event.target.value })}>
            {!["Draft", "Published"].includes(status) && <option value={status}>{status}</option>}
            <option value="Draft">Draft</option><option value="Published">Published</option>
          </select></label>
          <p className={styles.help}>Status is metadata only. Saving overwrites this draft's post.json; it does not copy the post to a published container.</p>
        </fieldset>
        {uploading && <p role="status">Uploading cover image...</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <footer className={styles.footer}>
        <p>Changes are applied locally. Use Save draft to persist them.</p>
        <button type="button" onClick={onClose}>Done</button>
      </footer>
    </aside>
  );
}
