import { Extension } from "@tiptap/core";

/**
 * Global block attributes.
 *
 * The editor toolbar has always offered alignment, but no extension supplied
 * the attribute, so the choice was silently dropped. These globals make
 * alignment (and the colour/width controls the inspector will drive) real,
 * stored attributes rather than presentational CSS.
 */

export const textAlignValues = ["left", "center", "right", "justify"] as const;
export type TextAlign = (typeof textAlignValues)[number];

export const widthValues = ["auto", "25%", "33%", "50%", "66%", "75%", "100%"] as const;
export type BlockWidth = (typeof widthValues)[number];

function styleAttribute(styles: Record<string, string | undefined>) {
  const declaration = Object.entries(styles)
    .filter(([, value]) => Boolean(value))
    .map(([property, value]) => `${property}: ${value}`)
    .join("; ");
  return declaration ? { style: declaration } : {};
}

/** Node types that accept the `textAlign` attribute. */
export const alignableTypes = [
  "paragraph",
  "heading",
  "blockquote",
  "callout",
  "image",
  "video",
  "audio",
  "iframe",
  "youtube",
  "vimeo",
  "codeBlock",
] as const;

/** Node types that accept the `blockWidth` attribute. */
export const widthableTypes = [
  "paragraph",
  "heading",
  "blockquote",
  "callout",
  "codeBlock",
] as const;

/** Node types that accept the `backgroundColor` / `textColor` attributes. */
export const colourableTypes = [
  "paragraph",
  "heading",
  "blockquote",
  "callout",
  "codeBlock",
] as const;

export const GlobalBlockAttributes = Extension.create({
  name: "globalBlockAttributes",

  addGlobalAttributes() {
    return [
      {
        types: [...alignableTypes],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.textAlign || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              styleAttribute({ "text-align": attributes.textAlign as string | undefined }),
          },
        },
      },
      {
        types: [...widthableTypes],
        attributes: {
          blockWidth: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("data-width") ?? null,
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.blockWidth ? { "data-width": attributes.blockWidth } : {},
          },
        },
      },
      {
        types: [...colourableTypes],
        attributes: {
          backgroundColor: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              styleAttribute({ "background-color": attributes.backgroundColor as string | undefined }),
          },
          textColor: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.color || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              styleAttribute({ color: attributes.textColor as string | undefined }),
          },
        },
      },
    ];
  },
});

export default GlobalBlockAttributes;
