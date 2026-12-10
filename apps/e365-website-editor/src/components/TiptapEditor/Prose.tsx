import type { JSONContent } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { createSchemaExtensions } from "@e365website/blocks";
import { useContentEditor } from "../RichTextEditor/useContentEditor";

/**
 * The preview renders the shared schema only — no placeholder, no uploads and
 * no block focus outline. The extension instances are shared because they are
 * immutable configuration.
 */
const previewExtensions = createSchemaExtensions();

export function Prose({ blocks, className }: { blocks: JSONContent[]; className?: string | undefined }) {
  const editor = useContentEditor(previewExtensions, blocks, () => {}, true);
  return <EditorContent editor={editor} {...(className ? { className } : {})} />;
}
