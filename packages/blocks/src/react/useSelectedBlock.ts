import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";

export interface SelectedBlock {
  pos: number;
  nodeType: string;
  attrs: Record<string, unknown>;
}

/**
 * Tracks the top-level block that owns the current selection.
 *
 * The block is resolved with the same rule the block toolbar uses — the
 * outermost container of the selection — so the inspector and the toolbar
 * always agree on which block is being edited.
 */
export function useSelectedBlock(editor: Editor | null): SelectedBlock | null {
  const [selected, setSelected] = useState<SelectedBlock | null>(null);

  useEffect(() => {
    if (!editor) {
      setSelected(null);
      return;
    }

    const active = editor;

    function read() {
      const { selection } = active.state;
      if (selection.$from.depth === 0) {
        setSelected(null);
        return;
      }
      const pos = selection.$from.before(1);
      const node = active.state.doc.nodeAt(pos);
      setSelected(node ? { pos, nodeType: node.type.name, attrs: node.attrs } : null);
    }

    read();
    active.on("transaction", read);
    return () => {
      active.off("transaction", read);
    };
  }, [editor]);

  return selected;
}
