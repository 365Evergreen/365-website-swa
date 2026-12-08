import type { JSONContent } from "@tiptap/core";

export type BlockType =
  | "paragraph" | "heading2" | "heading3" | "bulletList" | "orderedList"
  | "blockquote" | "codeBlock" | "horizontalRule" | "callout"
  | "columns2" | "columns3" | "accordion"
  | "image" | "video" | "audio" | "youtube" | "vimeo" | "embed";

export type UploadableMediaType = Extract<BlockType, "image" | "video" | "audio">;

export interface BlockDrawerProps {
  id: string;
  open: boolean;
  disabled?: boolean;
  docked?: boolean;
  onClose: () => void;
  onInsert: (content: JSONContent) => boolean;
  onUpload?: (type: UploadableMediaType, file: File, description: string) => Promise<boolean>;
}

export interface MediaBlockInput {
  url: string;
  description: string;
}
