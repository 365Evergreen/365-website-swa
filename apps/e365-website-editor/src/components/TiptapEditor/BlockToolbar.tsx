import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  ArrowDown, ArrowUp, Bold, Code2, Copy, Image as ImageIcon, Italic, List, ListOrdered,
  MoreVertical, Pilcrow, Quote, Trash2,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { deleteBlock, duplicateBlock, getActiveBlock, moveBlock } from "./BlockFocus";
import { codeLanguages } from "../tiptap/CodeBlockExtension/languages";
import styles from "./BlockToolbar.module.css";

interface Props {
  editor: Editor;
  visible: boolean;
  disabled: boolean;
  surfaceRef: RefObject<HTMLDivElement | null>;
}

export function BlockToolbar({ editor, visible, disabled, surfaceRef }: Props) {
  const revision = useEditorState({ editor, selector: ({ transactionNumber }) => transactionNumber });
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const block = getActiveBlock(editor.state);
  const kind = block?.node.type.name ?? "paragraph";
  const textblock = editor.state.selection.$from.parent.isTextblock;
  const blockType = editor.isActive("heading", { level: 2 }) ? "heading2"
    : editor.isActive("heading", { level: 3 }) ? "heading3"
    : editor.isActive("codeBlock") ? "codeBlock"
    : editor.isActive("blockquote") ? "blockquote" : "paragraph";
  const alignable = ["paragraph", "heading", "image", "video", "audio", "embed", "iframe", "youtube", "vimeo"].includes(kind);
  const language = String(editor.getAttributes("codeBlock").language ?? "plaintext");

  useLayoutEffect(() => {
    if (!visible) return;
    function measure() {
      const current = getActiveBlock(editor.state);
      const node = current ? editor.view.nodeDOM(current.pos) : null;
      const surface = surfaceRef.current;
      if (node instanceof HTMLElement && surface && toolbarRef.current) {
        surface.style.setProperty("--block-toolbar-space", `${Math.max(68, toolbarRef.current.offsetHeight + 16)}px`);
        setTop(Math.max(0, node.getBoundingClientRect().top - surface.getBoundingClientRect().top - toolbarRef.current.offsetHeight - 8));
      }
    }
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (surfaceRef.current) observer?.observe(surfaceRef.current);
    if (toolbarRef.current) observer?.observe(toolbarRef.current);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [editor, revision, visible, surfaceRef]);

  function apply(transaction: ReturnType<typeof moveBlock>) {
    if (!transaction || disabled) return;
    editor.view.dispatch(transaction);
    editor.view.focus();
  }

  return (
    <div ref={toolbarRef} className={styles.toolbar} style={{ top }} role="group" aria-label="Block formatting"
      aria-hidden={!visible} inert={!visible}
      onMouseDown={(event) => {
        if (event.button === 0 && event.target instanceof Element && event.target.closest("button")) event.preventDefault();
      }}>
      {textblock ? (
        <select aria-label="Block type" value={blockType} disabled={disabled} onChange={(event) => {
          const chain = editor.chain();
          switch (event.target.value) {
            case "heading2": chain.setHeading({ level: 2 }).run(); break;
            case "heading3": chain.setHeading({ level: 3 }).run(); break;
            case "blockquote": chain.toggleBlockquote().run(); break;
            case "codeBlock": chain.toggleCodeBlock().run(); break;
            default: chain.clearNodes().setParagraph().run();
          }
        }}>
          <option value="paragraph">Paragraph</option><option value="heading2">Heading 2</option><option value="heading3">Heading 3</option>
          <option value="blockquote">Quote</option><option value="codeBlock">Code</option>
        </select>
      ) : <span className={styles.identity} title={kind}>{kind === "image" ? <ImageIcon size={20} /> : <Pilcrow size={20} />}</span>}
      <div className={styles.movers}>
        <button type="button" aria-label="Move block up" title="Move block up" disabled={disabled || !block || block.pos === 0}
          onClick={() => apply(moveBlock(editor.state, -1))}><ArrowUp size={15} /></button>
        <button type="button" aria-label="Move block down" title="Move block down"
          disabled={disabled || !block || block.pos + block.node.nodeSize === editor.state.doc.content.size}
          onClick={() => apply(moveBlock(editor.state, 1))}><ArrowDown size={15} /></button>
      </div>
      {alignable && <select className={styles.alignment} aria-label="Block alignment"
        value={String(block?.node.attrs.textAlign ?? "left")} disabled={disabled}
        onChange={(event) => {
          if (block) editor.commands.updateAttributes(kind, { textAlign: event.target.value });
        }}>
        <option value="left">Align left</option><option value="center">Align center</option><option value="right">Align right</option>
      </select>}
      {editor.isActive("codeBlock") && <select aria-label="Code language" value={language} disabled={disabled}
        onChange={(event) => { editor.commands.updateAttributes("codeBlock", { language: event.target.value }); }}>
        {!codeLanguages.some(([value]) => value === language) && <option value={language}>{language}</option>}
        {codeLanguages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>}
      {textblock && !editor.isActive("codeBlock") && <>
        <span className={styles.separator} />
        <button type="button" aria-label="Bold" title="Bold (Ctrl+B)" aria-pressed={editor.isActive("bold")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={18} /></button>
        <button type="button" aria-label="Italic" title="Italic (Ctrl+I)" aria-pressed={editor.isActive("italic")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={18} /></button>
        <button type="button" aria-label="Bulleted list" title="Bulleted list" aria-pressed={editor.isActive("bulletList")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18} /></button>
        <button type="button" aria-label="Numbered list" title="Numbered list" aria-pressed={editor.isActive("orderedList")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18} /></button>
        <button type="button" aria-label="Quote" title="Quote" aria-pressed={editor.isActive("blockquote")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={18} /></button>
        <button type="button" aria-label="Code block" title="Code block" aria-pressed={editor.isActive("codeBlock")} disabled={disabled}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}><Code2 size={18} /></button>
      </>}
      <details className={styles.more} onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
        <summary aria-label="Block actions" title="Block actions"><MoreVertical size={18} /></summary>
        <div className={styles.menu}>
          <button type="button" disabled={disabled} onClick={(event) => {
            event.currentTarget.closest("details")?.removeAttribute("open");
            apply(duplicateBlock(editor.state));
          }}><Copy size={16} />Duplicate block</button>
          <button type="button" disabled={disabled} onClick={(event) => {
            event.currentTarget.closest("details")?.removeAttribute("open");
            apply(deleteBlock(editor.state));
          }}><Trash2 size={16} />Delete block</button>
        </div>
      </details>
    </div>
  );
}
