/* eslint-disable @typescript-eslint/no-explicit-any */
import { Node } from '@tiptap/core'
import styles from './Columns.module.css'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    columns: {
      /**
       * Insert a column layout wrapper
       */
      insertColumns: (count: number) => ReturnType,
    }
  }
}

export const Columns = Node.create({
  name: 'columns',

  group: 'block',

  content: 'column+',

  selectable: true,

  draggable: false,

  addAttributes() {
    return {
      count: {
        default: 2,
        parseHTML: element => Number(element.getAttribute('data-count') ?? 2),
        renderHTML: attributes => ({ 'data-count': attributes.count }),
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: `div[data-type="columns"]`,
      },
    ]
  },

  renderHTML({ node }) {
    const count = node.attrs.count || 2
    const layoutClass = count === 3 ? styles.layoutThreeCols : styles.layoutTwoCols

    return ['div', { 'data-type': 'columns', 'data-count': count, class: `${styles.columnsContainer} ${layoutClass}` }, 0]
  },

  addCommands() {
    return {
      insertColumns: 
        (count = 2) => 
        ({ commands }) => commands.insertContent({
          type: this.name,
          attrs: { count },
          content: Array.from({ length: count }, () => ({
            type: "column", content: [{ type: "paragraph" }],
          })),
        }),
    }
  },
})
export default Columns
