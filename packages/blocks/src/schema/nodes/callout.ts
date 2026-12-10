import { mergeAttributes, Node } from "@tiptap/core";

export const calloutTypes = ["info", "warning", "success", "error"] as const;

export type CalloutType = (typeof calloutTypes)[number];

function readCalloutType(element: HTMLElement): CalloutType {
  const raw = element.getAttribute("data-variant") ?? element.getAttribute("data-callout-type");
  return (calloutTypes as readonly string[]).includes(raw ?? "")
    ? (raw as CalloutType)
    : "info";
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    callout: {
      /** Insert a callout notice container. */
      insertCallout: (attributes?: { type?: CalloutType }) => ReturnType;
    };
  }
}

export const Callout = Node.create({
  name: "callout",
  group: "block",
  // `block+` lets users nest paragraphs, headings or lists inside the callout.
  content: "block+",
  defining: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      type: {
        default: "info",
        parseHTML: (element: HTMLElement) => readCalloutType(element),
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-variant": attributes.type,
          "data-callout-type": attributes.type,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const type: CalloutType = (calloutTypes as readonly string[]).includes(String(node.attrs.type))
      ? (node.attrs.type as CalloutType)
      : "info";

    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "callout",
        class: `e365-block-callout e365-block-callout--${type}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertCallout:
        (attributes = { type: "info" as CalloutType }) =>
        ({ editor }) => {
          const defaultParagraph = editor.schema.nodes.paragraph?.createAndFill();
          if (!defaultParagraph) return false;

          const calloutNode = this.type.create(attributes, defaultParagraph);
          return editor.chain().insertContent(calloutNode.toJSON()).run();
        },
    };
  },
});

export default Callout;
