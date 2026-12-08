// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { contentExtensions } from "./extensions";
import { ImageUpload } from "./ImageUpload";

describe("active editor extension registry", () => {
  let editor: Editor | undefined;
  afterEach(() => { editor?.destroy(); });

  it.each([
    ["accordionHeader", "accordionContent"],
    ["accordionSummary", "accordionBody"],
  ])("loads and preserves %s/%s accordion blocks", (header, body) => {
    const accordion = {
      type: "accordion",
      content: [
        { type: header, content: [{ type: "text", text: "Summary" }] },
        { type: body, content: [{ type: "paragraph", content: [{ type: "text", text: "Details" }] }] },
      ],
    };
    editor = new Editor({
      extensions: contentExtensions,
      content: { type: "doc", content: [accordion] },
    });
    expect(() => editor?.state.doc.check()).not.toThrow();
    expect(editor.getJSON().content).toEqual([accordion]);
  });

  it("registers each extension once when image uploads are enabled", () => {
    editor = new Editor({
      extensions: [...contentExtensions, ImageUpload.configure({
        upload: async (file) => `https://example.com/${file.name}`,
        onError: (message) => { throw new Error(message); },
      })],
    });
    const names = editor.extensionManager.extensions.map((extension) => extension.name);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
    expect(names.filter((name) => name === "fileHandler")).toHaveLength(1);
  });

  it("preserves code text and language through JSON and HTML round trips", () => {
    editor = new Editor({
      extensions: contentExtensions,
      content: { type: "doc", content: [{
        type: "codeBlock", attrs: { language: "typescript" },
        content: [{ type: "text", text: "const value: number = 1;\n\nconsole.log(value);" }],
      }, { type: "paragraph" }] },
    });
    const saved = editor.getJSON();
    const html = editor.getHTML();
    editor.commands.setContent(html);
    expect(editor.getJSON()).toEqual(saved);
    editor.commands.setContent(saved);
    expect(editor.getHTML()).toBe(html);
  });
});
