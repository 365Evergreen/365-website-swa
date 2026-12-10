import type { JSONContent } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { useId, useRef, useState } from "react";
import { BlockDrawer } from "../BlockDrawer/BlockDrawer";
import { useEditorExtensions } from "../TiptapEditor/extensions";
import { useContentEditor } from "./useContentEditor";
import styles from "./RichTextEditor.module.css";

interface RichTextEditorProps {
  value: JSONContent[];
  onChange: (value: JSONContent[]) => void;
  disabled?: boolean;
}

export function RichTextEditor({ value, onChange, disabled = false }: RichTextEditorProps) {
  const [blocksOpen, setBlocksOpen] = useState(false);
  const drawerId = useId();
  const blocksButton = useRef<HTMLButtonElement>(null);
  const extensions = useEditorExtensions();
  const editor = useContentEditor(extensions, value, onChange, disabled, () => setBlocksOpen(true));

  if (!editor) return <p>Preparing editor…</p>;

  return (
    <section className={styles.wrapper} aria-label="Article body editor">
      <div className={styles.toolbar} role="group" aria-label="Text formatting">
        <button ref={blocksButton} type="button" aria-expanded={blocksOpen} aria-controls={drawerId}
          onClick={() => setBlocksOpen((open) => !open)}>Add block</button>
        <fieldset className={styles.formatting} disabled={disabled}>
          <legend className={styles.srOnly}>Format selected text</legend>
          <button type="button" aria-pressed={editor.isActive("bold")} data-active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>Bold</button>
          <button type="button" aria-pressed={editor.isActive("italic")} data-active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>Italic</button>
          <button type="button" aria-pressed={editor.isActive("heading", { level: 2 })} data-active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading</button>
          <button type="button" aria-pressed={editor.isActive("bulletList")} data-active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>Bullets</button>
          <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>Undo</button>
          <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>Redo</button>
        </fieldset>
      </div>
      <div className={styles.workspace}>
        <BlockDrawer id={drawerId} open={blocksOpen} disabled={disabled}
          onClose={() => { setBlocksOpen(false); blocksButton.current?.focus(); }}
          onInsert={(block) => editor.chain().focus().insertContent(
            ["image", "video", "audio", "embed", "iframe", "youtube", "vimeo", "horizontalRule"].includes(block.type ?? "")
              ? [block, { type: "paragraph" }]
              : block,
          ).run()} />
        <EditorContent editor={editor} className={styles.content} />
      </div>
    </section>
  );
}
