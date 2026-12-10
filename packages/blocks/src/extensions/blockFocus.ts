import { Extension, type JSONContent } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Plugin, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface ActiveBlock {
  pos: number;
  node: Node;
}

/**
 * Resolves the top-level block that owns the current selection. Nested
 * selections (inside a column, callout or accordion) resolve to their
 * outermost container so block actions always act on one whole block.
 */
export function getActiveBlock(state: EditorState): ActiveBlock | null {
  const { selection } = state;
  if (selection instanceof NodeSelection && selection.$from.depth === 0) {
    return { pos: selection.from, node: selection.node };
  }
  if (selection.$from.depth > 0) {
    return { pos: selection.$from.before(1), node: selection.$from.node(1) };
  }
  return null;
}

/** Selects a block by position, choosing a node or text selection as appropriate. */
export function selectBlockAtPos(transaction: Transaction, pos: number): Transaction {
  const node = transaction.doc.nodeAt(pos);
  if (!node) throw new Error("The selected block is no longer available.");
  return transaction.setSelection(node.isLeaf
    ? NodeSelection.create(transaction.doc, pos)
    : TextSelection.near(transaction.doc.resolve(pos + 1)));
}

export function moveBlock(state: EditorState, direction: -1 | 1): Transaction | null {
  const block = getActiveBlock(state);
  if (!block) return null;
  const { pos, node } = block;
  const sibling = direction < 0
    ? state.doc.resolve(pos).nodeBefore : state.doc.nodeAt(pos + node.nodeSize);
  if (!sibling) return null;
  const target = direction < 0 ? pos - sibling.nodeSize : pos + sibling.nodeSize;
  const transaction = state.tr.delete(pos, pos + node.nodeSize).insert(target, node);
  return selectBlockAtPos(transaction, target).scrollIntoView();
}

export function duplicateBlock(state: EditorState): Transaction | null {
  const block = getActiveBlock(state);
  if (!block) return null;
  const target = block.pos + block.node.nodeSize;
  return selectBlockAtPos(state.tr.insert(target, block.node), target).scrollIntoView();
}

export function deleteBlock(state: EditorState): Transaction | null {
  const block = getActiveBlock(state);
  return block ? state.tr.delete(block.pos, block.pos + block.node.nodeSize).scrollIntoView() : null;
}

function getInsertionBlock(state: EditorState): ActiveBlock | null {
  const { selection } = state;
  for (let depth = selection.$from.depth; depth > 0; depth--) {
    if (selection.$from.node(depth).type.name !== "column") continue;
    if (selection instanceof NodeSelection && selection.$from.depth === depth) {
      return { pos: selection.from, node: selection.node };
    }
    if (depth < selection.$from.depth) {
      return { pos: selection.$from.before(depth + 1), node: selection.$from.node(depth + 1) };
    }
  }
  return getActiveBlock(state);
}

export function insertBlockAtSelection(state: EditorState, content: JSONContent, append = false): Transaction {
  const active = getInsertionBlock(state);
  const replaceEmpty = !append && active?.node.isTextblock && active.node.content.size === 0;
  const from = append || !active ? state.doc.content.size
    : replaceEmpty ? active.pos : active.pos + active.node.nodeSize;
  const to = replaceEmpty && active ? active.pos + active.node.nodeSize : from;
  const node = state.schema.nodeFromJSON(content);
  const paragraph = state.schema.nodes.paragraph;
  if (!paragraph) throw new Error("The editor requires a paragraph node.");
  const nodes = node.isLeaf ? [node, paragraph.create()] : [node];
  return selectBlockAtPos(state.tr.replaceWith(from, to, nodes), from).scrollIntoView();
}

/** Draws the focus outline around the block that owns the selection. */
export const BlockFocus = Extension.create({
  name: "blockFocus",
  addProseMirrorPlugins: () => [new Plugin({
    props: {
      decorations(state) {
        const block = getActiveBlock(state);
        return block ? DecorationSet.create(state.doc, [
          Decoration.node(block.pos, block.pos + block.node.nodeSize, { class: "has-block-focus" }),
        ]) : null;
      },
    },
  })],
});

export default BlockFocus;
