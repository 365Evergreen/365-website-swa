import { describe, expect, it } from "vitest";

import {
  assertSafeFilename,
  assertSafeSegment,
  draftItemPath,
  indexItemPath,
  mediaItemPath,
} from "./paths.js";

describe("segment validation", () => {
  it.each(["00001", "post-2", "a_b"])("accepts %s", (value) => {
    expect(() => assertSafeSegment(value, "postId")).not.toThrow();
  });

  it.each(["../etc", "with space", "", ".", "..", "a/b"])(
    "rejects %s",
    (value) => {
      expect(() => assertSafeSegment(value, "postId")).toThrow(
        "Invalid postId"
      );
    }
  );
});

describe("filename validation", () => {
  it.each(["cover.webp", "hero-image.jpg", "diagram_v2.png"])(
    "accepts %s",
    (value) => {
      expect(() => assertSafeFilename(value, "media filename")).not.toThrow();
    }
  );

  it.each([".hidden", "with space.png", "..", "a/b.png", ""])(
    "rejects %s",
    (value) => {
      expect(() => assertSafeFilename(value, "media filename")).toThrow(
        "Invalid media filename"
      );
    }
  );
});

describe("item paths", () => {
  it("places post.json inside the post folder", () => {
    expect(draftItemPath("posts", "00001")).toBe("posts/00001/post.json");
  });

  it("places media next to the post it belongs to", () => {
    expect(mediaItemPath("posts", "00001", "cover.webp")).toBe(
      "posts/00001/cover.webp"
    );
  });

  it("builds the generated index path", () => {
    expect(indexItemPath("posts")).toBe("posts/index.json");
  });

  it("rejects traversal in a postId", () => {
    expect(() => draftItemPath("posts", "../00001")).toThrow("Invalid postId");
    expect(() => mediaItemPath("posts", "00001", "../../secret")).toThrow(
      "Invalid media filename"
    );
  });
});
