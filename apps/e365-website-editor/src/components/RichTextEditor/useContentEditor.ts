import type { JSONContent } from "@tiptap/core";
import { useEditor } from "@tiptap/react";
import { useEffect, useMemo, useRef } from "react";
import { toEditorDocument } from "../../lib/contentBlocks";
import { contentExtensions } from "../TiptapEditor/extensions";
import { ImageUpload, type ImageUploadOptions } from "../TiptapEditor/ImageUpload";
import styles from "./RichTextEditor.module.css";

export function useContentEditor(
  value: JSONContent[],
  onChange: (value: JSONContent[]) => void,
  disabled = false,
  onSlash?: () => void,
  imageUpload?: ImageUploadOptions,
) {
  const uploadHandlers = useRef(imageUpload);
  useEffect(() => { uploadHandlers.current = imageUpload; });
  const hasUploads = Boolean(imageUpload);
  const extensions = useMemo(() => [
    ...contentExtensions,
    ...(hasUploads ? [ImageUpload.configure({
      upload: (file: File) => {
        if (!uploadHandlers.current) throw new Error("Image uploading is unavailable.");
        return uploadHandlers.current.upload(file);
      },
      onError: (message: string) => {
        if (!uploadHandlers.current) throw new Error(message);
        uploadHandlers.current.onError(message);
      },
    })] : []),
  ], [hasUploads]);
  const editor = useEditor({
    extensions,
    content: toEditorDocument(value),
    editable: !disabled,
    editorProps: {
      attributes: { class: styles.editor ?? "", role: "textbox", "aria-label": "Article body", "aria-multiline": "true" },
      handleKeyDown: (view, event) => {
        const { $from, empty } = view.state.selection;
        if (event.key === "/" && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey
          && empty && $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 && onSlash) {
          onSlash();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: instance }) => onChange(instance.getJSON().content ?? []),
  });

  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON().content ?? []) !== JSON.stringify(value)) {
      editor.commands.setContent(toEditorDocument(value), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  return editor;
}
