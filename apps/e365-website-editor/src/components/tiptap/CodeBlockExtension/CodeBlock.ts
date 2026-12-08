// CustomCodeBlock.ts
import BaseCodeBlock from '@tiptap/extension-code-block'
import { mergeAttributes } from '@tiptap/core'
import styles from './CodeBlock.module.css'

export const CodeBlock = BaseCodeBlock.extend({
  // Define how the HTML is rendered inside the editor schema
  renderHTML({ node, HTMLAttributes }) {
    return [
      'pre', 
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: styles.codeBlockWrapper,
        'data-language': node.attrs.language || 'plaintext'
      }),
      [
        'code', 
        { class: [styles.codeBlock, node.attrs.language ? `${this.options.languageClassPrefix}${node.attrs.language}` : ""].filter(Boolean).join(" ") },
        0 // 0 specifies where the text content is injected
      ]
    ]
  },
})
