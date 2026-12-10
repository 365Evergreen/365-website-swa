import { useEffect, useMemo, useRef } from "react";
import type { Extensions } from "@tiptap/core";
import { createEditorExtensions, type ImageUploadOptions } from "@e365website/blocks";

export { createEditorExtensions, createSchemaExtensions } from "@e365website/blocks";
export type { ImageUploadOptions } from "@e365website/blocks";

export interface UseEditorExtensionsOptions {
  /** Text shown in an empty document. */
  placeholder?: string;
  /** Enables paste/drop image uploads when supplied. */
  imageUpload?: ImageUploadOptions;
}

/**
 * Builds the editor's extension list.
 *
 * The extension instances must keep a stable identity for the lifetime of the
 * editor: Tiptap compares the extension array by reference when it re-applies
 * options, and a re-created `ImageUpload` would capture a stale upload
 * handler. The handlers are therefore read through a ref so the extension stays
 * the same object while the handler underneath it stays current.
 */
export function useEditorExtensions(options: UseEditorExtensionsOptions = {}): Extensions {
  const handlers = useRef(options.imageUpload);
  useEffect(() => {
    handlers.current = options.imageUpload;
  });

  const hasUploads = Boolean(options.imageUpload);
  const { placeholder } = options;

  return useMemo(
    () =>
      createEditorExtensions({
        ...(placeholder ? { placeholder } : {}),
        ...(hasUploads
          ? {
              imageUpload: {
                upload: (file: File) => {
                  const current = handlers.current;
                  if (!current) throw new Error("Image uploading is unavailable.");
                  return current.upload(file);
                },
                onError: (message: string) => {
                  const current = handlers.current;
                  if (!current) throw new Error(message);
                  current.onError(message);
                },
              },
            }
          : {}),
      }),
    [hasUploads, placeholder],
  );
}
