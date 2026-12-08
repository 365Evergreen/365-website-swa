import type { JSONContent } from "@tiptap/core";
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

export function isMediaBlock(type: BlockType): boolean {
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

export function mediaUrl(type: BlockType, input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a complete HTTPS URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Use an HTTPS URL without embedded credentials.");
  }
  if (type === "youtube") {
    const host = url.hostname;
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(host)) {
      id = url.pathname === "/watch" ? url.searchParams.get("v") : /^\/(?:embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1] ?? null;
    }
    if (!id || !/^[\w-]{11}$/.test(id)) throw new Error("Enter a valid YouTube video URL.");
    return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  if (type === "vimeo") {
    if (!["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(url.hostname)) {
      throw new Error("Enter a valid Vimeo video URL.");
    }
    const id = /^\/(?:video\/)?(\d+)\/?$/.exec(url.pathname)?.[1];
    if (!id) throw new Error("Enter a valid Vimeo video URL.");
    return `https://player.vimeo.com/video/${id}`;
  }
  return url.href;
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
