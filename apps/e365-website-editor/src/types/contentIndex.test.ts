import { describe, expect, it } from "vitest";
import { parseContentIndex } from "./contentIndex";

const sample = {
  schemaVersion: 1,
  generatedAt: "2026-12-08",
  version: "20260712065531",
  postCount: "1",
  posts: [{
    id: "00001",
    title: "5 Copilot concepts in under 5 minutes",
    status: "Published",
    modified: "2026-12-08T07:59:55Z",
    category: "Copilot",
    slug: "5-copilot-concepts-in-under-5-minutes",
  }],
};

describe("parseContentIndex", () => {
  it("normalises a string postCount while preserving leading-zero IDs", () => {
    const result = parseContentIndex(sample);
    expect(result.postCount).toBe(1);
    expect(result.posts[0]?.id).toBe("00001");
  });

  it("accepts a null category", () => {
    const result = parseContentIndex({ ...sample, posts: [{ ...sample.posts[0], category: null }] });
    expect(result.posts[0]?.category).toBeNull();
  });

  it("rejects unsupported schema versions", () => {
    expect(() => parseContentIndex({ ...sample, schemaVersion: 2 })).toThrow();
  });
});
