import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { blockExtensions } from "../RichTextEditor/blockExtensions";
import { blocks, createBlock, isMediaBlock, mediaUrl, searchBlocks } from "./blocks";

describe("drawer blocks", () => {
  const schema = getSchema([StarterKit.configure({ codeBlock: false }), ...blockExtensions]);

  it("finds blocks by trimmed, case-insensitive labels and multiword queries", () => {
    expect(searchBlocks("  HEADING 2 ").map((block) => block.type)).toEqual(["heading2"]);
    expect(searchBlocks("columns").map((block) => block.type)).toEqual(["columns2", "columns3"]);
    expect(searchBlocks("not a real block")).toEqual([]);
    expect(searchBlocks(" ")).toHaveLength(blocks.length);
  });

  it.each(blocks)("creates a schema-valid $label block that round-trips through JSON", ({ type }) => {
    const url = type === "youtube" ? "https://youtu.be/dQw4w9WgXcQ"
      : type === "vimeo" ? "https://vimeo.com/123456789" : "https://example.com/media";
    const block = createBlock(type, isMediaBlock(type) ? { url, description: "Accessible description" } : undefined);
    const node = schema.nodeFromJSON({ type: "doc", content: [block] });
    expect(() => node.check()).not.toThrow();
    expect(node.toJSON().content?.[0]?.type).toBe(block.type);
    expect(schema.nodeFromJSON(node.toJSON()).eq(node)).toBe(true);
  });

  it("creates independent editable columns and accordion regions", () => {
    const columns = createBlock("columns3");
    expect(columns.content).toHaveLength(3);
    expect(columns.content?.[0]).not.toBe(columns.content?.[1]);
    expect(createBlock("accordion").content?.map((node) => node.type)).toEqual(["accordionHeader", "accordionContent"]);
  });

  it.each(["javascript:alert(1)", "data:text/html,test", "http://example.com", "https://user:pass@example.com", "not a URL"])("rejects unsafe media URL %s", (url) => {
    expect(() => mediaUrl("embed", url)).toThrow();
  });

  it("normalizes provider links to HTTPS embed URLs", () => {
    expect(mediaUrl("youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(mediaUrl("vimeo", "https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
  });

  it.each(["https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "https://example.com/dQw4w9WgXcQ", "https://youtube.com/watch?v=invalid"])("rejects invalid provider URL %s", (url) => {
    expect(() => mediaUrl("youtube", url)).toThrow("valid YouTube");
  });

  it("requires accessible descriptions for media", () => {
    expect(() => createBlock("image", { url: "https://example.com/image.jpg", description: " " })).toThrow("alternative text");
    expect(() => createBlock("embed", { url: "https://example.com", description: "" })).toThrow("accessible title");
  });

  it.each([
    ["https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", true],
    ["https://player.vimeo.com/video/123456789", true],
    ["https://example.com/embed", false],
    ["https://www.youtube-nocookie.com.evil.example/embed", false],
  ])("restricts embed permissions to trusted video origins: %s", (src, trusted) => {
    const node = schema.node("embed", { src, title: "Video" });
    const output = node.type.spec.toDOM?.(node);
    expect(output).toMatchObject(["iframe", {
      sandbox: trusted ? "allow-scripts allow-presentation allow-same-origin" : "allow-scripts allow-presentation",
      referrerpolicy: trusted ? "strict-origin-when-cross-origin" : "no-referrer",
    }]);
  });
});
