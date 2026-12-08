import { describe, expect, it } from "vitest";
import { blocksSchema, toEditorDocument } from "./contentBlocks";

const blocks = [
  { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Heading" }] },
  { type: "paragraph", content: [{ type: "text", text: "Formatted", marks: [{ type: "bold" }] }] },
  { type: "image", attrs: { src: "https://example.com/image.webp", alt: "An image", width: 640 } },
  { type: "columns", content: [{ type: "column", content: [{ type: "paragraph" }] }] },
];

describe("stored block arrays", () => {
  it("round-trips separate nodes and nested attributes without stringifying them", () => {
    expect(blocksSchema.parse(JSON.parse(JSON.stringify(blocks)))).toEqual(blocks);
    expect(blocksSchema.parse(toEditorDocument(blocks))).toEqual(blocks);
  });

  it.each([blocks, { type: "doc", content: blocks }])("normalizes previously stringified content", (value) => {
    expect(blocksSchema.parse(JSON.stringify(value))).toEqual(blocks);
  });

  it("accepts empty posts", () => {
    expect(blocksSchema.parse([])).toEqual([]);
    expect(blocksSchema.parse({ type: "doc" })).toEqual([]);
  });

  it.each([null, {}, ["stringified block"], [{ type: "doc" }], [{ type: "text", text: "not a block" }], [{ type: "paragraph", content: ["text"] }]])("rejects malformed block content: %j", (value) => {
    expect(() => blocksSchema.parse(value)).toThrow();
  });

  it("reports invalid legacy JSON", () => {
    expect(() => blocksSchema.parse("{broken")).toThrow("Blocks contains invalid JSON");
  });
});
