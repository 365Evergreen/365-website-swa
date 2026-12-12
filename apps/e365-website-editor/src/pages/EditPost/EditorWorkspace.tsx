import { isNodeSelection, type JSONContent } from "@tiptap/core";
import { EditorContent, useEditorState } from "@tiptap/react";
import type { Transaction } from "@tiptap/pm/state";
import {
  ArrowLeft, Check, ChevronRight, Eye, PanelRight, Plus, Redo2, Undo2, X,
} from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { insertBlockAtSelection } from "@e365website/blocks";
import { BlockDrawer } from "../../components/BlockDrawer/BlockDrawer";
import { createBlock } from "../../components/BlockDrawer/blocks";
import type { UploadableMediaType } from "../../components/BlockDrawer/types";
import { useContentEditor } from "../../components/RichTextEditor/useContentEditor";
import { BlockToolbar } from "../../components/TiptapEditor/BlockToolbar";
import { useEditorExtensions } from "../../components/TiptapEditor/extensions";
import { Prose } from "../../components/TiptapEditor/Prose";
import { SettingsDrawer } from "../../components/SettingsDrawer/SettingsDrawer";
import type { PostSettings } from "../../components/SettingsDrawer/types";
import { getMediaUrl } from "../../services/mediaService";
import type { PostContent } from "../../types/content";
import editorStyles from "../../components/RichTextEditor/RichTextEditor.module.css";
import styles from "./EditPost.module.css";

interface EditorWorkspaceProps {
  source: string;
  post: PostContent;
  saving: boolean;
  uploading: boolean;
  dirty: boolean;
  canSave: boolean;
  error: string | null;
  message: string | null;
  onChange: (changes: Partial<PostSettings> & { Blocks?: JSONContent[] }) => void;
  onSave: () => void;
  onUpload: (file: File) => Promise<string>;
}

function Preview({ post, source, onClose, returnFocusRef }: { post: PostContent; source: string; onClose: () => void; returnFocusRef: RefObject<HTMLButtonElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [imageFailed, setImageFailed] = useState(false);
  let coverUrl: string | null = null;
  let coverError: string | null = null;
  if (post.featuredImage) {
    try {
      coverUrl = post.featuredImage.startsWith("https://")
        ? new URL(post.featuredImage).href
        : getMediaUrl(source, post.postId, post.featuredImage);
    } catch (cause: unknown) {
      coverError = cause instanceof Error ? cause.message : "The cover image URL is invalid.";
    }
  }

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      returnFocusRef.current?.focus();
    };
  }, [returnFocusRef]);

  return (
    <dialog ref={dialog} className={styles.preview} aria-labelledby={headingId} onCancel={onClose}>
      <header className={styles.previewHeader}>
        <div><h2 id={headingId}>Post preview</h2><p>Unsaved changes included. Nothing has been published.</p></div>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close preview" autoFocus><X size={20} /></button>
      </header>
      <article className={styles.previewArticle}>
        <h1>{post.title || "Untitled post"}</h1>
        {post.excerpt && <p className={styles.previewExcerpt}>{post.excerpt}</p>}
        {(coverError || imageFailed) && <p className={styles.error} role="alert">{coverError ?? "The cover image could not be loaded. Check its URL or upload a replacement."}</p>}
        {coverUrl && !imageFailed && <img className={styles.previewCover} src={coverUrl} alt="Post cover" onError={() => setImageFailed(true)} />}
        <Prose blocks={post.Blocks} className={styles.previewContent} />
      </article>
    </dialog>
  );
}

export function EditorWorkspace({ source, post, saving, uploading, dirty, canSave, error, message, onChange, onSave, onUpload }: EditorWorkspaceProps) {
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 1099px)").matches);
  const [blocksOpen, setBlocksOpen] = useState(!compact);
  const [settingsOpen, setSettingsOpen] = useState(!compact);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [blockEditorFocused, setBlockEditorFocused] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const blocksId = useId();
  const settingsId = useId();
  const blocksButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const titleInput = useRef<HTMLTextAreaElement>(null);
  const appendRequested = useRef(false);
  const pendingCanvasFocus = useRef(false);
  const blockSurface = useRef<HTMLDivElement>(null);

  function openInserter(append = false) {
    appendRequested.current = append;
    setBlocksOpen(true);
    if (compact) setSettingsOpen(false);
    requestAnimationFrame(() => document.getElementById(blocksId)?.querySelector<HTMLInputElement>('input[type="search"]')?.focus());
  }

  const extensions = useEditorExtensions({
    imageUpload: {
      upload: async (file) => {
        setUploadError(null);
        return getMediaUrl(source, post.postId, await onUpload(file));
      },
      onError: setUploadError,
    },
  });
  const editor = useContentEditor(extensions, post.Blocks, (Blocks) => onChange({ Blocks }), saving, openInserter);
  const editorState = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null;
      const text = current.state.doc.textBetween(0, current.state.doc.content.size, " ").trim();
      const selectedNode = isNodeSelection(current.state.selection) ? current.state.selection.node : null;
      const label = selectedNode?.type.name ?? current.state.selection.$from.parent.type.name;
      return {
        canUndo: current.can().undo(), canRedo: current.can().redo(),
        label,
        hasBlockSelection: selectedNode ? selectedNode.isBlock : current.state.selection.$from.depth > 0,
        words: text ? text.split(/\s+/).length : 0,
      };
    },
  });

  useLayoutEffect(() => {
    if (pendingCanvasFocus.current && editor && !(compact && blocksOpen)) {
      pendingCanvasFocus.current = false;
      editor.view.focus();
    }
  }, [editor, compact, blocksOpen, post.Blocks]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1099px)");
    function resize(event: MediaQueryListEvent) {
      setCompact(event.matches);
      if (event.matches) {
        setBlocksOpen(false);
        setSettingsOpen(false);
      }
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  useEffect(() => {
    const input = titleInput.current;
    if (!input) return;
    const resize = () => { input.style.height = "auto"; input.style.height = `${input.scrollHeight}px`; };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [post.title]);

  useEffect(() => {
    function saveShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "s"
        && !event.defaultPrevented && !event.isComposing && !previewOpen) {
        event.preventDefault();
        if (!event.repeat && canSave && !saving && !uploading) onSave();
      }
    }
    window.addEventListener("keydown", saveShortcut);
    return () => window.removeEventListener("keydown", saveShortcut);
  }, [canSave, saving, uploading, previewOpen, onSave]);

  function insertBlock(content: JSONContent) {
    if (!editor || saving) return false;
    finishInsertion(insertBlockAtSelection(editor.state, content, appendRequested.current));
    return true;
  }

  function finishInsertion(transaction: Transaction) {
    if (!editor || editor.isDestroyed) throw new Error("The editor is no longer available.");
    pendingCanvasFocus.current = compact;
    editor.view.dispatch(transaction);
    appendRequested.current = false;
    if (compact) setBlocksOpen(false);
    else editor.view.focus();
  }

  async function uploadMediaBlock(type: UploadableMediaType, file: File, description: string) {
    if (!editor || editor.isDestroyed || saving) throw new Error("The editor is not ready for media uploads.");
    let bookmark = editor.state.selection.getBookmark();
    const append = appendRequested.current;
    const mapSelection = ({ transaction }: { transaction: Transaction }) => {
      bookmark = bookmark.map(transaction.mapping);
    };
    editor.on("transaction", mapSelection);
    try {
      const filename = await onUpload(file);
      if (editor.isDestroyed) throw new Error("The editor was closed before the upload finished.");
      const content = createBlock(type, { url: getMediaUrl(source, post.postId, filename), description });
      const state = editor.state.apply(editor.state.tr.setSelection(bookmark.resolve(editor.state.doc)));
      finishInsertion(insertBlockAtSelection(state, content, append));
      return true;
    } finally {
      editor.off("transaction", mapSelection);
    }
  }

  const selectedLabel = (editorState?.label ?? "paragraph").replace(/([a-z])([A-Z])/g, "$1 $2");
  const showBlockToolbar = blockEditorFocused && Boolean(editorState?.hasBlockSelection)
    && !previewOpen && !(compact && (blocksOpen || settingsOpen));

  return (
    <main className={styles.main} aria-label="Post editor">
      <header className={styles.topbar}>
        <div className={styles.tools}>
          <Link className={styles.back} to="/" aria-label="Back to drafts" title="Back to drafts" onClick={(event) => {
            if (dirty && !window.confirm("Leave this post? Your unsaved changes will be lost.")) event.preventDefault();
          }}><ArrowLeft size={20} aria-hidden="true" /></Link>
          <button ref={blocksButton} className={`${styles.iconButton} ${styles.inserterButton}`} type="button" aria-label="Add block" title="Add block"
            aria-expanded={blocksOpen} aria-controls={blocksId} onClick={() => blocksOpen ? setBlocksOpen(false) : openInserter()}>
            {blocksOpen ? <X size={20} /> : <Plus size={20} />}
          </button>
          <span className={styles.separator} />
          <button className={styles.iconButton} type="button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={saving || !editorState?.canUndo} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={20} /></button>
          <button className={styles.iconButton} type="button" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={saving || !editorState?.canRedo} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={20} /></button>
        </div>
        <div className={styles.documentName}><strong>{post.title || "Untitled post"}</strong><span>Post &middot; {post.status ?? "Draft"}</span></div>
        <div className={styles.actions}>
          <span className={styles.saveState} role="status">{saving ? "Saving..." : uploading ? "Uploading..." : dirty ? <><span className={styles.unsavedDot} />Unsaved changes</> : <><Check size={15} />Saved</>}</span>
          <button ref={previewButton} type="button" className={styles.previewButton} onClick={() => setPreviewOpen(true)} aria-label="Preview post" title="Preview post"><Eye size={18} /><span>Preview</span></button>
          <button className={styles.primaryButton} type="button" onClick={onSave} disabled={saving || uploading || !canSave}>{saving ? "Saving..." : "Save draft"}</button>
          <span className={styles.separator} />
          <button ref={settingsButton} className={styles.iconButton} type="button" aria-label="Post settings" title="Post settings"
            aria-expanded={settingsOpen} aria-controls={settingsId} onClick={() => {
              setSettingsOpen((open) => !open);
              if (compact) setBlocksOpen(false);
            }}><PanelRight size={20} /></button>
        </div>
      </header>
      {(error || uploadError || message) && <div className={styles.notices}>
        {(error || uploadError) && <p className={styles.error} role="alert">{error || uploadError}</p>}
        {message && <p className={styles.success} role="status">{message}</p>}
      </div>}

      <div className={styles.workspace} data-blocks-open={blocksOpen} data-settings-open={settingsOpen}>
        <BlockDrawer id={blocksId} open={blocksOpen} disabled={saving || uploading} docked onInsert={insertBlock} onUpload={uploadMediaBlock}
          onClose={() => { setBlocksOpen(false); blocksButton.current?.focus(); }} />
        <section className={styles.canvas} aria-label="Writing canvas" inert={compact && (blocksOpen || settingsOpen)}>
          <div className={styles.paper}>
            <label className={styles.srOnly} htmlFor={`${settingsId}-title`}>Post title</label>
            <textarea ref={titleInput} id={`${settingsId}-title`} className={styles.title} rows={1} placeholder="Add title"
              value={post.title} disabled={saving} onChange={(event) => onChange({ title: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  editor?.commands.focus("start");
                }
              }} />
            <div onFocusCapture={() => setBlockEditorFocused(true)} onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setBlockEditorFocused(false);
            }}>
              <div ref={blockSurface} className={styles.writingArea} data-block-active={showBlockToolbar}>
                {editor && <BlockToolbar editor={editor} visible={showBlockToolbar} disabled={saving} surfaceRef={blockSurface} />}
                <EditorContent editor={editor} className={editorStyles.content} />
              </div>
            </div>
            <button type="button" className={styles.appendBlock} disabled={saving || !editor} onClick={() => {
              openInserter(true);
            }}><span>Add a block</span><Plus size={18} aria-hidden="true" /></button>
          </div>
        </section>
        {compact && (blocksOpen || settingsOpen) && <button type="button" className={styles.panelBackdrop} tabIndex={-1} aria-label="Close sidebar" onClick={() => {
          if (blocksOpen) { setBlocksOpen(false); blocksButton.current?.focus(); }
          else { setSettingsOpen(false); settingsButton.current?.focus(); }
        }} />}
        <SettingsDrawer id={settingsId} open={settingsOpen} post={post} disabled={saving} docked onChange={onChange} onUpload={onUpload}
          onClose={() => { setSettingsOpen(false); settingsButton.current?.focus(); }} />
      </div>
      <footer className={styles.statusbar}>
        <div>Post<ChevronRight size={13} aria-hidden="true" /><span className={styles.blockName}>{selectedLabel}</span></div>
        <span className={styles.shortcut}>Ctrl / Cmd + S to save</span>
        <span>{editorState?.words ?? 0} {(editorState?.words ?? 0) === 1 ? "word" : "words"}</span>
      </footer>
      {previewOpen && <Preview post={post} source={source} onClose={() => setPreviewOpen(false)} returnFocusRef={previewButton} />}
    </main>
  );
}
