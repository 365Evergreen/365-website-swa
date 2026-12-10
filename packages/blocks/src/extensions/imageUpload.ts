import { Extension } from "@tiptap/core";
import { FileHandler } from "@tiptap/extension-file-handler";
import type { Transaction } from "@tiptap/pm/state";

export interface ImageUploadOptions {
  upload: (file: File) => Promise<string>;
  onError: (message: string) => void;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageUpload: { uploadImages: (files: File[], position?: number) => ReturnType };
  }
}

export const ImageUpload = Extension.create<ImageUploadOptions>({
  name: "imageUpload",
  addCommands() {
    return {
      uploadImages: (files, position) => ({ editor, dispatch }) => {
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (!editor.isEditable || !images.length) return false;
        if (!dispatch) return true;
        const { upload, onError } = this.options;
        if (!upload || !onError) throw new Error("Image upload and error handlers are required.");
        let from = position ?? editor.state.selection.from;
        let to = position ?? editor.state.selection.to;
        const mapPosition = ({ transaction }: { transaction: Transaction }) => {
          from = transaction.mapping.map(from);
          to = transaction.mapping.map(to);
        };
        editor.on("transaction", mapPosition);
        void (async () => {
          try {
            for (const file of images) {
              const src = await upload(file);
              if (editor.isDestroyed) return;
              if (!editor.isEditable) throw new Error("The editor is no longer editable. Retry the image upload.");
              const selection = editor.state.selection;
              let nextPosition = from;
              const inserted = editor.chain()
                .insertContentAt({ from, to }, [
                  { type: "image", attrs: { src, alt: file.name, title: file.name } },
                  { type: "paragraph" },
                ])
                .command(({ tr }) => {
                  nextPosition = tr.selection.from;
                  tr.setSelection(selection.map(tr.doc, tr.mapping));
                  return true;
                }).run();
              if (!inserted) throw new Error(`Unable to insert uploaded image: ${file.name}`);
              from = to = nextPosition;
            }
          } catch (error: unknown) {
            onError(error instanceof Error ? error.message : "Unable to upload image.");
          } finally {
            editor.off("transaction", mapPosition);
          }
        })();
        return true;
      },
    };
  },
  addExtensions: () => [FileHandler.configure({
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml"],
    consumePasteEvent: true,
    onPaste: (editor, files) => { editor.commands.uploadImages(files); },
    onDrop: (editor, files, pos) => { editor.commands.uploadImages(files, pos); },
  })],
});

export default ImageUpload;
