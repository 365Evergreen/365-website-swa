import { getSchema } from "@tiptap/core";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { deleteBlock, duplicateBlock, getActiveBlock, insertBlockAtSelection, moveBlock } from "./blockFocus";
import { createSchemaExtensions } from "./schemaExtensions";

const schema = getSchema(createSchemaExtensions());
function stateAtImage() {
  const doc = schema.nodeFromJSON({
    type: "doc", content: [
      { type: "paragraph", content: [{ type: "text", text: "First" }] },
      { type: "image", attrs: { src: "https://example.com/image.webp", alt: "Preserve me" } },
      { type: "paragraph", content: [{ type: "text", text: "Last" }] },
    ],
  });
  return EditorState.create({ doc, selection: NodeSelection.create(doc, doc.firstChild!.nodeSize) });
}

describe("individual block actions", () => {
  it("moves a selected image without merging or losing adjacent blocks", () => {
    const state = stateAtImage();
    const transaction = moveBlock(state, -1);
    expect(transaction).not.toBeNull();
    const next = state.apply(transaction!);
    expect(next.doc.toJSON().content.map((node: { type: string }) => node.type)).toEqual(["image", "paragraph", "paragraph"]);
    expect(getActiveBlock(next)?.node.attrs.alt).toBe("Preserve me");
    expect(moveBlock(next, -1)).toBeNull();
    const movedDown = next.apply(moveBlock(next, 1)!);
    expect(movedDown.doc.eq(state.doc)).toBe(true);
  });

  it("duplicates and deletes one complete block at a time", () => {
    const state = stateAtImage();
    const duplicated = state.apply(duplicateBlock(state)!);
    expect(duplicated.doc.childCount).toBe(4);
    expect(duplicated.doc.child(1).eq(duplicated.doc.child(2))).toBe(true);
    expect(duplicated.apply(deleteBlock(duplicated)!).doc.eq(state.doc)).toBe(true);
  });

  it("treats a nested selection as one top-level layout block", () => {
    const doc = schema.nodeFromJSON({
      type: "doc", content: [{ type: "columns", content: [
        { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "Nested" }] }] },
        { type: "column", content: [{ type: "paragraph" }] },
      ] }],
    });
    const state = EditorState.create({ doc, selection: TextSelection.create(doc, 3) });
    expect(getActiveBlock(state)?.node.type.name).toBe("columns");
    expect(state.apply(duplicateBlock(state)!).doc.childCount).toBe(2);
    const inserted = state.apply(insertBlockAtSelection(state, { type: "paragraph" }));
    expect(inserted.doc.childCount).toBe(1);
    expect(inserted.doc.child(0).child(0).childCount).toBe(2);
    expect(inserted.doc.child(0).child(1).eq(doc.child(0).child(1))).toBe(true);
    const appended = state.apply(insertBlockAtSelection(state, { type: "paragraph" }, true));
    expect(appended.doc.childCount).toBe(2);
    expect(appended.doc.child(0).eq(doc.child(0))).toBe(true);
  });

  it("adds a separate paragraph instead of merging new block content into existing text", () => {
    const state = stateAtImage();
    const selected = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 3)));
    const inserted = selected.apply(insertBlockAtSelection(selected, { type: "paragraph" }));
    expect(inserted.doc.childCount).toBe(4);
    expect(inserted.doc.child(0).textContent).toBe("First");
    expect(inserted.doc.child(1).textContent).toBe("");
  });

  it("replaces an empty placeholder with a selected image and a paragraph for continued typing", () => {
    const doc = schema.nodeFromJSON({ type: "doc", content: [{ type: "paragraph" }] });
    const state = EditorState.create({ doc, selection: TextSelection.create(doc, 1) });
    const inserted = state.apply(insertBlockAtSelection(state, {
      type: "image", attrs: { src: "https://example.com/image.webp", alt: "New image" },
    }));
    expect(inserted.doc.childCount).toBe(2);
    expect(inserted.doc.firstChild?.type.name).toBe("image");
    expect(inserted.doc.lastChild?.type.name).toBe("paragraph");
    expect(inserted.selection).toBeInstanceOf(NodeSelection);
  });

  it("replaces a column placeholder and keeps subsequent blocks in that column", () => {
    const doc = schema.nodeFromJSON({
      type: "doc", content: [{ type: "columns", content: [
        { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "Other column" }] }] },
        { type: "column", content: [{ type: "paragraph" }] },
      ] }],
    });
    const firstColumn = doc.firstChild!.firstChild!;
    const state = EditorState.create({ doc, selection: TextSelection.create(doc, firstColumn.nodeSize + 3) });
    const imageState = state.apply(insertBlockAtSelection(state, {
      type: "image", attrs: { src: "https://example.com/image.webp", alt: "Nested image" },
    }));
    expect(imageState.doc.childCount).toBe(1);
    expect(imageState.doc.firstChild?.firstChild?.eq(firstColumn)).toBe(true);
    const column = imageState.doc.firstChild!.child(1);
    expect(column.childCount).toBe(2);
    expect(column.firstChild?.type.name).toBe("image");
    expect(column.lastChild?.type.name).toBe("paragraph");
    const next = imageState.apply(insertBlockAtSelection(imageState, { type: "heading", attrs: { level: 2 } }));
    expect(next.doc.firstChild!.child(1).child(1).type.name).toBe("heading");
    expect(() => next.doc.check()).not.toThrow();
  });
});
