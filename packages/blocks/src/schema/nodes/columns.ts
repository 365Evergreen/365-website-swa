import { mergeAttributes, Node } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    columns: {
      /** Insert a column layout wrapper. */
      insertColumns: (count: number) => ReturnType;
    };
  }
}

export const Columns = Node.create({
  name: "columns",
  group: "block",
  content: "column+",
  defining: true,
  selectable: true,

  addAttributes() {
    return {
      count: {
        default: 2,
        parseHTML: (element: HTMLElement) => Number(element.getAttribute("data-count") ?? 2),
        renderHTML: (attributes: Record<string, unknown>) => ({ "data-count": attributes.count }),
      },
      gap: {
        default: "normal",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-gap") ?? "normal",
        renderHTML: (attributes: Record<string, unknown>) => ({ "data-gap": attributes.gap }),
      },
      verticalAlign: {
        default: "top",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-vertical-align") ?? "top",
        renderHTML: (attributes: Record<string, unknown>) => ({
          "data-vertical-align": attributes.verticalAlign,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="columns"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const count = Number(node.attrs.count ?? 2);
    const layoutClass = count === 3 ? "e365-block-columns--three" : "e365-block-columns--two";

    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "columns",
        "data-count": count,
        class: `e365-block-columns ${layoutClass}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertColumns:
        (count = 2) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { count },
            content: Array.from({ length: count }, () => ({
              type: "column",
              content: [{ type: "paragraph" }],
            })),
          }),
    };
  },
});

export const Column = Node.create({
  name: "column",
  content: "block+",
  defining: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      width: {
        default: "100%",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-width") ?? element.style.width ?? "100%",
        renderHTML: (attributes: Record<string, unknown>) => ({ "data-width": attributes.width }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="column"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "column",
        "data-width": node.attrs.width,
        class: "e365-block-column",
      }),
      0,
    ];
  },
});

export default Columns;
