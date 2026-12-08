import type { JSONContent } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { useContentEditor } from "../RichTextEditor/useContentEditor";

export function Prose({ blocks, className }: { blocks: JSONContent[]; className?: string | undefined }) {
  const editor = useContentEditor(blocks, () => {}, true);
  return <EditorContent editor={editor} {...(className ? { className } : {})} />;
}
