import BaseCodeBlock from "@tiptap/extension-code-block";
import { mergeAttributes } from "@tiptap/core";

export const CodeBlock = BaseCodeBlock.extend({
  renderHTML({ node, HTMLAttributes }) {
    return [
      "pre",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "e365-block-code",
        "data-language": node.attrs.language || "plaintext",
      }),
      [
        "code",
        {
          class: [
            "e365-block-code__inner",
            node.attrs.language ? `${this.options.languageClassPrefix}${node.attrs.language}` : "",
          ]
            .filter(Boolean)
            .join(" "),
        },
        0,
      ],
    ];
  },
});

export default CodeBlock;
