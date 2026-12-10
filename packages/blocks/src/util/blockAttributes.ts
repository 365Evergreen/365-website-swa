import type { Node } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";

/**
 * Writes an attribute onto a specific block node.
 *
 * `editor.commands.updateAttributes` targets the node that owns the current
 * selection, which is usually the nested paragraph rather than the block the
 * user selected. The inspector addresses the block by position instead, so the
 * change always lands on the node the user is actually looking at.
 */
export function setBlockAttribute(
  transaction: Transaction,
  pos: number,
  attribute: string,
  value: unknown,
): Transaction {
  const node = transaction.doc.nodeAt(pos);
  if (!node) throw new Error("The selected block is no longer available.");
  return transaction.setNodeMarkup(pos, undefined, {
    ...node.attrs,
    [attribute]: value,
  });
}

/** Reads an attribute from a block node, tolerating missing values. */
export function blockAttribute(node: Node, attribute: string): unknown {
  return node.attrs[attribute];
}
