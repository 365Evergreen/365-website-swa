import type { JSONContent } from "@tiptap/core";
import { mediaUrl as resolveMediaUrl } from "@e365website/blocks";
import type { BlockType, MediaBlockInput } from "./types";

export const blocks: ReadonlyArray<{ type: BlockType; label: string; icon: string }> = [
  { type: "paragraph", label: "Paragraph", icon: "paragraph" },
  { type: "heading2", label: "Heading 2", icon: "heading2" },
  { type: "heading3", label: "Heading 3", icon: "heading3" },
  { type: "bulletList", label: "List", icon: "list" },
  { type: "orderedList", label: "Numbered", icon: "numbered" },
  { type: "blockquote", label: "Quote", icon: "quote" },
  { type: "codeBlock", label: "Code", icon: "code" },
  { type: "horizontalRule", label: "Divider", icon: "divider" },
  { type: "callout", label: "Callout", icon: "info" },
  { type: "columns2", label: "2 Columns", icon: "columns2" },
  { type: "columns3", label: "3 Columns", icon: "columns3" },
  { type: "accordion", label: "Accordion", icon: "accordion" },
  { type: "image", label: "Image", icon: "image" },
  { type: "video", label: "Video", icon: "video" },
  { type: "audio", label: "Audio", icon: "audio" },
  { type: "youtube", label: "YouTube", icon: "play" },
  { type: "vimeo", label: "Vimeo", icon: "video" },
  { type: "embed", label: "Embed", icon: "globe" },
];

export type MediaBlockType = Extract<BlockType, "image" | "video" | "audio" | "youtube" | "vimeo" | "embed">;

export function isMediaBlock(type: BlockType): type is MediaBlockType {
  return ["image", "video", "audio", "youtube", "vimeo", "embed"].includes(type);
}

export const blockGroups: ReadonlyArray<{ label: string; types: readonly BlockType[] }> = [
  { label: "Text", types: ["paragraph", "heading2", "heading3", "bulletList", "orderedList", "blockquote", "codeBlock", "callout"] },
  { label: "Design", types: ["horizontalRule", "columns2", "columns3", "accordion"] },
  { label: "Media", types: ["image", "video", "audio"] },
  { label: "Embeds", types: ["youtube", "vimeo", "embed"] },
];

export function searchBlocks(query: string) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return blocks.filter((block) => words.every((word) => `${block.label} ${block.type}`.toLocaleLowerCase().includes(word)));
}

/**
 * Resolves a media URL through the shared URL policy, so the editor, the node
 * renderers and the public site all accept and canonicalise the same links.
 */
export function mediaUrl(type: MediaBlockType, input: string): string {
  return resolveMediaUrl(type, input);
}

const paragraph = (): JSONContent => ({ type: "paragraph" });

export function createBlock(type: BlockType, media?: MediaBlockInput): JSONContent {
  if (isMediaBlock(type)) {
    if (!media) throw new Error("A media URL is required.");
    if (!media.description.trim()) throw new Error(type === "image" ? "Describe the image for alternative text." : "Enter an accessible title for this media.");
    return {
      type: type === "embed" ? "iframe" : type,
      attrs: {
        src: mediaUrl(type, media.url),
        title: media.description.trim(),
        ...(type === "image" ? { alt: media.description.trim() } : {}),
        ...(["youtube", "vimeo", "embed"].includes(type) ? { provider: type } : {}),
      },
    };
  }
  switch (type) {
    case "heading2": return { type: "heading", attrs: { level: 2 } };
    case "heading3": return { type: "heading", attrs: { level: 3 } };
    case "bulletList":
    case "orderedList": return { type, content: [{ type: "listItem", content: [paragraph()] }] };
    case "blockquote":
    case "callout": return { type, content: [paragraph()] };
    case "columns2":
    case "columns3": return {
      type: "columns",
      attrs: { count: type === "columns2" ? 2 : 3 },
      content: Array.from({ length: type === "columns2" ? 2 : 3 }, () => ({ type: "column", content: [paragraph()] })),
    };
    case "accordion": return {
      type: "accordion",
      content: [
        { type: "accordionHeader", content: [{ type: "text", text: "Accordion title" }] },
        { type: "accordionContent", content: [paragraph()] },
      ],
    };
    default: return { type };
  }
}
