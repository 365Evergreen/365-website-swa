import { useEffect, useRef, useState } from 'react';
import type { DraftContent } from '../../types/content';
import { ApiError, getDraft, mediaUrl, saveDraft, uploadMedia } from '../../lib/contentApi';
import type { AppConfig } from '../../lib/config';
import { RichTextEditor } from './RichTextEditor';
import { StatusBanner } from '../StatusBanner';

interface DraftEditorProps {
  config: AppConfig;
  slug: string;
  onClose: () => void;
}

type Notice = { tone: 'info' | 'success' | 'warning' | 'error'; message: string } | null;

function messageFrom(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}

export function DraftEditor({ config, slug, onClose }: DraftEditorProps) {
  const [draft, setDraft] = useState<DraftContent | null>(null);
  const [etag, setEtag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = async (signal?: AbortSignal) => {
    setLoading(true);
    setNotice(null);
    try {
      const result = await getDraft(config.apiBaseUrl, slug, signal);
      setDraft(result.document);
      setEtag(result.etag);
      setDirty(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setNotice({ tone: 'error', message: messageFrom(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [config.apiBaseUrl, slug]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const patch = (changes: Partial<DraftContent>) => {
    setDraft((current) => current ? { ...current, ...changes } : current);
    setDirty(true);
    setNotice(null);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setNotice({ tone: 'info', message: 'Saving draft…' });
    try {
      const result = await saveDraft(config.apiBaseUrl, draft, etag);
      setEtag(result.etag);
      setDirty(false);
      setNotice({ tone: 'success', message: 'Draft saved.' });
    } catch (error) {
      setNotice({ tone: error instanceof ApiError && error.status === 412 ? 'warning' : 'error', message: messageFrom(error) });
    } finally {
      setSaving(false);
    }
  };

  const upload = async () => {
    if (!mediaFile || !draft) return;
    setUploading(true);
    setNotice({ tone: 'info', message: `Uploading ${mediaFile.name}…` });
    try {
      await uploadMedia(config.apiBaseUrl, draft.slug, mediaFile, config.maxMediaBytes);
      patch({ featuredImage: mediaFile.name });
      setMediaFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setNotice({ tone: 'success', message: 'Image uploaded. Save the draft to persist the new filename.' });
    } catch (error) {
      setNotice({ tone: 'error', message: messageFrom(error) });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <main className="shell"><div className="loading-card">Loading <strong>{slug}</strong>…</div></main>;
  }

  if (!draft) {
    return (
      <main className="shell shell--narrow">
        {notice && <StatusBanner tone={notice.tone}>{notice.message}</StatusBanner>}
        <div className="empty-state">
          <h1>Draft unavailable</h1>
          <p>Check the slug and Worker configuration, then try again.</p>
          <div className="button-row">
            <button className="button button--primary" type="button" onClick={() => void load()}>Retry</button>
            <button className="button button--secondary" type="button" onClick={onClose}>Choose another slug</button>
          </div>
        </div>
      </main>
    );
  }

  const preview = draft.featuredImage
    ? mediaUrl(config.apiBaseUrl, draft.slug, draft.featuredImage)
    : null;

  return (
    <main className="shell">
      <header className="page-header">
        <div>
          <button className="back-link" type="button" onClick={onClose}>← All drafts</button>
          <p className="eyebrow">Draft editor</p>
          <h1>{draft.title || 'Untitled draft'}</h1>
          <p className="slug">/edit/{draft.slug}</p>
        </div>
        <div className="save-cluster">
          <span className={dirty ? 'save-state save-state--dirty' : 'save-state'}>{dirty ? 'Unsaved changes' : 'Up to date'}</span>
          <button className="button button--primary" type="button" disabled={saving || !dirty} onClick={() => void save()}>
            {saving ? 'Saving…' : 'Save draft'}
          </button>
        </div>
      </header>

      {notice && <StatusBanner tone={notice.tone}>{notice.message}</StatusBanner>}

      <div className="workspace">
        <section className="panel panel--main" aria-labelledby="content-heading">
          <div className="panel__heading">
            <p className="eyebrow">Content</p>
            <h2 id="content-heading">Article</h2>
          </div>

          <div className="field-grid">
            <label className="field">
              <span>Post ID</span>
              <input value={draft.postId} readOnly aria-readonly="true" />
            </label>
            <label className="field">
              <span>Category</span>
              <input value={draft.category ?? ''} onChange={(event) => patch({ category: event.target.value })} />
            </label>
            <label className="field field--wide">
              <span>Title</span>
              <input value={draft.title} onChange={(event) => patch({ title: event.target.value })} />
            </label>
          </div>

          <div className="field field--editor">
            <span>Body</span>
            <RichTextEditor value={draft.Blocks} onChange={(Blocks) => patch({ Blocks })} />
          </div>
        </section>

        <aside className="panel panel--aside" aria-labelledby="media-heading">
          <div className="panel__heading">
            <p className="eyebrow">Media</p>
            <h2 id="media-heading">Featured image</h2>
          </div>
          {preview ? (
            <img className="image-preview" src={preview} alt="Current featured image" />
          ) : (
            <div className="image-placeholder">No image selected</div>
          )}
          <label className="field">
            <span>Stored filename</span>
            <input value={draft.featuredImage ?? ''} onChange={(event) => patch({ featuredImage: event.target.value })} />
          </label>
          <label className="field">
            <span>Upload replacement</span>
            <input ref={fileInput} type="file" accept="image/*" onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)} />
          </label>
          <button className="button button--secondary button--full" type="button" disabled={!mediaFile || uploading} onClick={() => void upload()}>
            {uploading ? 'Uploading…' : 'Upload image'}
          </button>
          <p className="helper">Uploads to <code>media/{draft.slug}/filename</code>. The Worker must validate the file independently.</p>

          <div className="metadata">
            <h3>Concurrency</h3>
            <p>{etag ? 'ETag loaded. Saves use If-Match.' : 'No ETag was exposed. Saves cannot detect overwrites.'}</p>
            <button className="text-button" type="button" onClick={() => void load()}>Reload from storage</button>
          </div>
        </aside>
      </div>
    </main>
  );
}
