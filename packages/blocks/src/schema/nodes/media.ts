import { mergeAttributes, Node } from "@tiptap/core";
import ImageExtension from "@tiptap/extension-image";
import { isTrustedEmbedOrigin, mediaUrl, trustedEmbedOrigins, type MediaProvider } from "../../util/mediaUrl";

/**
 * Node kinds backed by the media factory.
 *
 * `iframe` is the generic embed node; `youtube` and `vimeo` are first-class
 * nodes so their canonical URLs are preserved and their providers stay
 * distinguishable in the inspector.
 */
export type MediaNodeKind = "video" | "audio" | "iframe" | "youtube" | "vimeo";

const embedKinds = ["iframe", "youtube", "vimeo"] as const;
type EmbedKind = (typeof embedKinds)[number];

function isEmbedKind(kind: MediaNodeKind): kind is EmbedKind {
  return (embedKinds as readonly string[]).includes(kind);
}

function tagFor(kind: MediaNodeKind): string {
  if (kind === "video" || kind === "audio") return kind;
  return "iframe";
}

function providerFor(kind: MediaNodeKind): MediaProvider {
  if (kind === "youtube") return "youtube";
  if (kind === "vimeo") return "vimeo";
  return "embed";
}

function originOf(src: string): string | null {
  try {
    return new URL(src).origin;
  } catch {
    return null;
  }
}

/**
 * Decides whether a parsed `<iframe>` belongs to this node kind. YouTube and
 * Vimeo embeds share the `<iframe>` tag with generic embeds, so they are told
 * apart by their provider origin or their `data-provider` hint.
 */
function acceptsParsedElement(kind: MediaNodeKind, element: HTMLElement): boolean {
  const hint = element.getAttribute("data-provider");
  const origin = originOf(element.getAttribute("src") ?? "");
  const isYoutube = origin === "https://www.youtube-nocookie.com";
  const isVimeo = origin === "https://player.vimeo.com";

  if (hint) return hint === providerFor(kind);
  if (kind === "youtube") return isYoutube;
  if (kind === "vimeo") return isVimeo;
  return !isYoutube && !isVimeo;
}

/**
 * Builds the final HTML attributes for a media node, applying the shared URL
 * policy and the embed sandbox/referrer rules.
 */
export function mediaAttributes(kind: MediaNodeKind, attributes: Record<string, unknown>) {
  const source = kind === "youtube" && attributes.videoId
    ? `https://www.youtube.com/watch?v=${String(attributes.videoId)}`
    : String(attributes.src ?? "");
  if (!source) return mergeAttributes(attributes);

  const src = mediaUrl(kind === "iframe" ? "embed" : kind, source);
  const trusted = isTrustedEmbedOrigin(src);

  return mergeAttributes(attributes, {
    src,
    ...(kind === "video" || kind === "audio" ? { controls: true, preload: "metadata" } : {}),
    ...(isEmbedKind(kind) ? {
      sandbox: trusted ? "allow-scripts allow-presentation allow-same-origin" : "allow-scripts allow-presentation",
      referrerpolicy: trusted ? "strict-origin-when-cross-origin" : "no-referrer",
      loading: "lazy",
      allowfullscreen: true,
    } : {}),
  });
}

function baseAttributes(kind: MediaNodeKind) {
  return {
    src: { default: null },
    title: { default: "" },
    ...(kind === "youtube" ? { videoId: { default: null } } : {}),
    ...(isEmbedKind(kind) ? {
      provider: {
        default: providerFor(kind),
        parseHTML: (element: HTMLElement) => element.getAttribute("data-provider") ?? providerFor(kind),
        renderHTML: (attributes: Record<string, unknown>) => ({ "data-provider": attributes.provider }),
      },
    } : {}),
    width: { default: null },
    height: { default: null },
  };
}

export function createMediaNode(kind: MediaNodeKind) {
  const tag = tagFor(kind);

  return Node.create({
    name: kind,
    group: "block",
    atom: true,
    draggable: true,
    selectable: true,

    addAttributes: () => baseAttributes(kind),

    parseHTML: () => [{
      tag: `${tag}[src]`,
      getAttrs: (element: HTMLElement) => {
        try {
          mediaAttributes(kind, { src: element.getAttribute("src") });
          return acceptsParsedElement(kind, element) ? null : false;
        } catch {
          return false;
        }
      },
    }],

    renderHTML: ({ node, HTMLAttributes }) => {
      // `provider` is rendered as `data-provider` by its own attribute spec.
      const { provider: _provider, ...attrs } = node.attrs as Record<string, unknown> & { provider?: unknown };
      const rendered = { ...HTMLAttributes } as Record<string, unknown>;
      if (!attrs.title) delete rendered.title;

      let resolved: Record<string, unknown>;
      try {
        resolved = mediaAttributes(kind, attrs);
      } catch {
        // A stored URL that no longer satisfies the URL policy must not break
        // rendering — show the block with its stored attributes instead.
        resolved = mergeAttributes(attrs);
      }
      if (!resolved.title) delete resolved.title;

      return [
        tag,
        mergeAttributes(rendered, resolved, {
          class: `e365-block-${kind === "iframe" ? "embed" : kind}`,
        }),
      ];
    },
  });
}

/**
 * `image` — the upstream Tiptap node extended with a lazy-loading default and
 * a stable block class. Alternative text lives in the `alt` attribute and is
 * preserved through save/load.
 */
export const Image = ImageExtension.extend({
  parseHTML() {
    return [{ tag: 'img[src]:not([src^="data:"])' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "img",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "e365-block-image",
        loading: "lazy",
      }),
    ];
  },
});

export const Video = createMediaNode("video");
export const Audio = createMediaNode("audio");
export const Iframe = createMediaNode("iframe");
export const YoutubeEmbed = createMediaNode("youtube");
export const Vimeo = createMediaNode("vimeo");

export { trustedEmbedOrigins };
export default createMediaNode;
