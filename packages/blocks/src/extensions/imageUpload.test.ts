// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageUpload } from "./imageUpload";
import { createSchemaExtensions } from "./schemaExtensions";

describe("image block uploads", () => {
  let editor: Editor | undefined;
  afterEach(() => { editor?.destroy(); });

  it("keeps multiple uploaded images as ordered block objects while the document changes", async () => {
    let finishUpload: ((url: string) => void) | undefined;
    const upload = vi.fn<(file: File) => Promise<string>>()
      .mockImplementationOnce(() => new Promise((resolve) => { finishUpload = resolve; }))
      .mockResolvedValueOnce("https://example.com/second.webp");
    const onError = vi.fn();
    editor = new Editor({
      extensions: [...createSchemaExtensions(), ImageUpload.configure({ upload, onError })],
      content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Existing" }] }] },
    });
    editor.commands.setTextSelection(9);
    expect(editor.commands.uploadImages([
      new File(["first"], "first.webp", { type: "image/webp" }),
      new File(["second"], "second.webp", { type: "image/webp" }),
    ])).toBe(true);
    editor.commands.insertContentAt(1, "Changed ");
    finishUpload?.("https://example.com/first.webp");
    await vi.waitFor(() => {
      expect(editor?.getJSON().content?.filter((block) => block.type === "image")).toHaveLength(2);
    });
    const blocks = editor.getJSON().content ?? [];
    expect(editor.state.doc.firstChild?.textContent).toBe("Changed Existing");
    expect(blocks.filter((block) => block.type === "image").map((block) => block.attrs?.src)).toEqual([
      "https://example.com/first.webp", "https://example.com/second.webp",
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("reports failed uploads without inserting a broken block", async () => {
    const onError = vi.fn();
    editor = new Editor({
      extensions: [...createSchemaExtensions(), ImageUpload.configure({
        upload: async () => { throw new Error("Storage unavailable."); }, onError,
      })],
    });
    editor.commands.uploadImages([new File(["image"], "image.webp", { type: "image/webp" })]);
    await vi.waitFor(() => { expect(onError).toHaveBeenCalledWith("Storage unavailable."); });
    expect(editor.getJSON().content?.some((block) => block.type === "image")).toBe(false);
  });
});
