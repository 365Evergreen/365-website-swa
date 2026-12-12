import type { JSONContent } from "@tiptap/core";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { preparePostForSave } from "../../components/SettingsDrawer/postSettings";
import type { PostSettings } from "../../components/SettingsDrawer/types";
import { getDraft, saveDraft } from "../../services/blobService";
import { uploadMedia } from "../../services/mediaService";
import type { PostContent } from "../../types/content";
import { EditorWorkspace } from "./EditorWorkspace";
import styles from "./EditPost.module.css";

export function EditPost() {
  const { source, postId } = useParams<{ source: string; postId: string }>();
  if (!source || !postId) return <main className={styles.loading}><Link to="/">Back to drafts</Link><p role="alert">No content source or postId was supplied in the editor URL.</p></main>;
  return <PostEditor key={`${source}/${postId}`} source={source} postId={postId} />;
}

function PostEditor({ source, postId }: { source: string; postId: string }) {
  const [post, setPost] = useState<PostContent | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [etag, setEtag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = post !== null && JSON.stringify(post) !== savedSnapshot;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getDraft(source, postId, controller.signal)
      .then(({ content, etag: currentEtag }: { content: PostContent; etag: string }) => {
        if (controller.signal.aborted) return;
        setPost(content);
        setSavedSnapshot(JSON.stringify(content));
        setEtag(currentEtag);
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load draft");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [source, postId]);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty || uploading || saving) event.preventDefault();
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, uploading, saving]);

  function updateSettings(changes: Partial<PostSettings> & { Blocks?: JSONContent[] }) {
    setPost((current) => current ? { ...current, ...changes } : current);
    setMessage(null);
  }

  async function handleSave() {
    if (!postId || !post || !etag || uploading || saving) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const prepared = preparePostForSave(post);
      const nextEtag = await saveDraft(source, postId, prepared, etag);
      setPost(prepared);
      setSavedSnapshot(JSON.stringify(prepared));
      setEtag(nextEtag);
      setMessage("Draft saved. The index remains a Power Automate-managed snapshot.");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to save draft");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className={styles.loading}><p role="status">Loading draft...</p></main>;
  if (!post) return <main className={styles.loading}><Link to={`/?source=${encodeURIComponent(source)}`}>Back to drafts</Link><p className={styles.error} role="alert">{error ?? "Draft unavailable"}</p></main>;

  return (
    <EditorWorkspace source={source} post={post} saving={saving} uploading={uploading} dirty={dirty} canSave={Boolean(etag)} error={error} message={message}
      onChange={updateSettings} onSave={() => void handleSave()}
      onUpload={async (file) => {
        setUploading(true);
        try {
          await uploadMedia(source, post.postId, file);
          return file.name;
        } finally {
          setUploading(false);
        }
      }} />
  );
}
