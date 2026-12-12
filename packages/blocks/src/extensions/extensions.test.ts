// @vitest-environment jsdom
import { Editor, type JSONContent } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { createEditorExtensions } from "./editorExtensions";
import { createSchemaExtensions } from "./schemaExtensions";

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
      extensions: createSchemaExtensions(),
      content: { type: "doc", content: [accordion] },
    });
    expect(() => editor?.state.doc.check()).not.toThrow();

    const saved = (editor.getJSON().content ?? []) as JSONContent[];
    expect(saved).toHaveLength(1);
    expect(saved[0]?.type).toBe("accordion");
    expect(saved[0]?.content?.map((node) => node.type)).toEqual([header, body]);
    expect(saved[0]?.content?.[0]?.content?.[0]?.text).toBe("Summary");
    expect(saved[0]?.content?.[1]?.content?.[0]?.content?.[0]?.text).toBe("Details");
  });

  it("registers each extension once when image uploads are enabled", () => {
    editor = new Editor({
      extensions: createEditorExtensions({
        imageUpload: {
          upload: async (file) => `https://example.com/${file.name}`,
          onError: (message) => { throw new Error(message); },
        },
      }),
    });
    const names = editor.extensionManager.extensions.map((extension) => extension.name);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
    expect(names.filter((name) => name === "fileHandler")).toHaveLength(1);
  });

  it("preserves code text and language through JSON and HTML round trips", () => {
    editor = new Editor({
      extensions: createSchemaExtensions(),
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

  it("stores alignment as a real attribute so the toolbar choice survives a save", () => {
    editor = new Editor({
      extensions: createSchemaExtensions(),
      content: { type: "doc", content: [{ type: "paragraph" }] },
    });
    editor.commands.setTextSelection(1);
    editor.commands.updateAttributes("paragraph", { textAlign: "center" });
    expect(editor.getJSON().content?.[0]?.attrs?.textAlign).toBe("center");
    expect(editor.getHTML()).toContain("text-align: center");
  });

  it("keeps alternative text on image blocks", () => {
    editor = new Editor({
      extensions: createSchemaExtensions(),
      content: { type: "doc", content: [
        { type: "image", attrs: { src: "https://example.com/image.webp", alt: "A descriptive caption" } },
      ] },
    });
    expect(editor.getJSON().content?.[0]?.attrs?.alt).toBe("A descriptive caption");
  });
});
