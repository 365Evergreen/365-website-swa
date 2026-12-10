import type { Extensions, JSONContent } from "@tiptap/core";
import { useEditor } from "@tiptap/react";
import { useEffect } from "react";
import { toEditorDocument } from "@e365website/blocks";
import styles from "./RichTextEditor.module.css";

export function useContentEditor(
  extensions: Extensions,
  value: JSONContent[],
  onChange: (value: JSONContent[]) => void,
  disabled = false,
  onSlash?: () => void,
) {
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
    if (!editor) return;

    // Compare the documents, not their JSON. The editor's JSON always carries
    // the schema's default attribute values, while the stored payload only
    // carries the attributes that were explicitly set, so a JSON comparison
    // would report a difference on every keystroke and reset the document.
    let incoming;
    try {
      incoming = editor.schema.nodeFromJSON(toEditorDocument(value));
    } catch (error) {
      console.error("The saved blocks could not be read into the editor.", error);
      return;
    }

    if (!editor.state.doc.eq(incoming)) {
      editor.commands.setContent(toEditorDocument(value), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  return editor;
}
