import { mergeAttributes, Node } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    accordion: {
      /** Insert a new accordion element tree. */
      insertAccordion: () => ReturnType;
    };
  }
}

export const Accordion = Node.create({
  name: "accordion",
  group: "block",
  // One or more header/content pairs. The widened expression accepts the
  // single-pair shape that earlier drafts were saved with.
  content: "((accordionHeader | accordionSummary) (accordionContent | accordionBody))+",
  isolating: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      open: {
        default: true,
        parseHTML: (element: HTMLElement) => element.hasAttribute("open"),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.open ? { open: "true" } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'details[data-type="accordion"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "details",
      mergeAttributes(HTMLAttributes, {
        "data-type": "accordion",
        class: "e365-block-accordion",
        ...(node.attrs.open ? { open: "true" } : {}),
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertAccordion:
        () =>
        ({ editor }) => {
          const headerNode = editor.schema.nodes.accordionHeader?.createAndFill();
          const defaultParagraph = editor.schema.nodes.paragraph?.createAndFill();
          const contentNode = editor.schema.nodes.accordionContent?.createAndFill({}, defaultParagraph);

          if (!headerNode || !contentNode) return false;

          const accordionTree = this.type.create({}, [headerNode, contentNode]);
          return editor.chain().insertContent(accordionTree.toJSON()).run();
        },
    };
  },
});

export const AccordionHeader = Node.create({
  name: "accordionHeader",
  // Strictly text only, preventing nested structural block injection.
  content: "text*",
  marks: "",
  defining: true,

  parseHTML() {
    return [{ tag: 'summary[data-type="accordion-header"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "summary",
      mergeAttributes(HTMLAttributes, {
        "data-type": "accordion-header",
        class: "e365-block-accordion__header",
      }),
      0,
    ];
  },
});

export const AccordionContent = Node.create({
  name: "accordionContent",
  // Allows any paragraph, list, image or iframe blocks inside the content area.
  content: "block+",
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="accordion-content"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "accordion-content",
        class: "e365-block-accordion__content",
      }),
      0,
    ];
  },
});

/**
 * Aliases kept for drafts saved before the header/content names were settled.
 * They are registered as first-class nodes so old content keeps parsing.
 */
export const AccordionSummary = AccordionHeader.extend({ name: "accordionSummary" });
export const AccordionBody = AccordionContent.extend({ name: "accordionBody" });

export default Accordion;
