import type { Extensions } from "@tiptap/core";
import Placeholder from "@tiptap/extension-placeholder";
import { BlockFocus } from "./blockFocus";
import { ImageUpload, type ImageUploadOptions } from "./imageUpload";
import { createSchemaExtensions } from "./schemaExtensions";

export interface EditorExtensionOptions {
  /** Text shown in an empty document. */
  placeholder?: string;
  /** Enables paste/drop image uploads when supplied. */
  imageUpload?: ImageUploadOptions;
}

/**
 * The full editor extension set: the shared schema plus the editor-only
 * behaviour (placeholder text, image uploads and the block focus outline).
 */
export function createEditorExtensions(options: EditorExtensionOptions = {}): Extensions {
  return [
    ...createSchemaExtensions(),
    Placeholder.configure({ placeholder: options.placeholder ?? "Start writing your post…" }),
    ...(options.imageUpload ? [ImageUpload.configure(options.imageUpload)] : []),
    BlockFocus,
  ];
}

export default createEditorExtensions;
