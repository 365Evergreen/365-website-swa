import { describe, expect, it } from "vitest";
import type { PostContent } from "../../types/content";
import { preparePostForSave } from "./postSettings";

const post: PostContent = {
  postId: "00001", title: "An Example Post", slug: "existing-slug",
  category: "Keep me", featuredImage: null, Blocks: [{ type: "paragraph" }],
};

describe("preparing post settings", () => {
  it("generates a missing slug without losing blocks or existing metadata", () => {
    const result = preparePostForSave({ ...post, title: "  Café & News! ", slug: "", excerpt: "Summary", status: "Published", customField: { keep: true } });
    expect(result).toMatchObject({ postId: "00001", slug: "cafe-news", category: "Keep me", excerpt: "Summary", status: "Published", customField: { keep: true } });
    expect(result.Blocks).toBe(post.Blocks);
  });

  it("preserves a manually supplied slug", () => {
    expect(preparePostForSave(post).slug).toBe("existing-slug");
  });

  it("reports missing titles and titles that need a manual slug", () => {
    expect(() => preparePostForSave({ ...post, title: " " })).toThrow("post title");
    expect(() => preparePostForSave({ ...post, title: "!!!", slug: "" })).toThrow("Enter a slug");
  });
});
