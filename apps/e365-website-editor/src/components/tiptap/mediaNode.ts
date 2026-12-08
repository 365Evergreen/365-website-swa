import { mergeAttributes, Node } from "@tiptap/core";
import { mediaUrl } from "../BlockDrawer/blocks";

type MediaKind = "image" | "video" | "audio" | "embed" | "iframe" | "youtube" | "vimeo";

export function mediaAttributes(kind: MediaKind, attributes: Record<string, unknown>) {
  const input = kind === "youtube" && attributes.videoId
    ? `https://www.youtube.com/watch?v=${String(attributes.videoId)}` : String(attributes.src ?? "");
  const src = mediaUrl(kind === "iframe" ? "embed" : kind, input);
  const trustedVideo = ["https://www.youtube-nocookie.com", "https://player.vimeo.com"].includes(new URL(src).origin);
  const embedded = ["embed", "iframe", "youtube", "vimeo"].includes(kind);
  return mergeAttributes(attributes, {
    src,
    ...(kind === "image" ? { loading: "lazy" } : {}),
    ...(kind === "video" || kind === "audio" ? { controls: true, preload: "metadata" } : {}),
    ...(embedded ? {
      sandbox: trustedVideo ? "allow-scripts allow-presentation allow-same-origin" : "allow-scripts allow-presentation",
      referrerpolicy: trustedVideo ? "strict-origin-when-cross-origin" : "no-referrer",
      loading: "lazy",
      allowfullscreen: true,
    } : {}),
  });
}

export function createMediaNode(name: Exclude<MediaKind, "image">) {
  const tag = name === "video" || name === "audio" ? name : "iframe";
  return Node.create({
    name,
    group: "block",
    atom: true,
    draggable: true,
    addAttributes: () => ({
      src: { default: null },
      title: { default: "" },
      width: { default: null },
      height: { default: null },
      ...(name === "youtube" ? { videoId: { default: null } } : {}),
      ...(name === "embed" ? {
        provider: {
          default: "embed",
          parseHTML: (element: HTMLElement) => element.getAttribute("data-provider") ?? "embed",
          renderHTML: (attributes: Record<string, unknown>) => ({ "data-provider": attributes.provider }),
        },
      } : {}),
    }),
    parseHTML: () => [{
      tag: `${tag}[src]`,
      getAttrs: (element: HTMLElement) => {
        try {
          mediaAttributes(name, { src: element.getAttribute("src") });
          return null;
        } catch {
          return false;
        }
      },
    }],
    renderHTML: ({ node, HTMLAttributes }) => [tag, mediaAttributes(name, { ...HTMLAttributes, ...node.attrs })],
  });
}
