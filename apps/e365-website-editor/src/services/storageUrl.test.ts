import {
  describe,
  expect,
  it,
} from "vitest";

import { buildBlobUrl, buildWorkerUrl } from "./storageUrl";

import { getDraftBlobPath } from "./blobService";

const endpoint =
  "https://e365webstorage.blob.core.windows.net";

describe("Azure blob URL construction", () => {
  it("builds the posts index URL", () => {
    const url = buildBlobUrl(
      endpoint,
      "contentdrafts",
      "posts/index.json",
      "?sv=test&sp=r"
    );

    expect(url).toBe(
      `${endpoint}/contentdrafts/posts/index.json?sv=test&sp=r`
    );
  });

  it("builds a postId-based draft path", () => {
    expect(
      getDraftBlobPath("00001")
    ).toBe(
      "posts/00001/post.json"
    );
  });

  it("builds the complete draft URL", () => {
    const url = buildBlobUrl(
      endpoint,
      "contentdrafts",
      getDraftBlobPath("00003"),
      "?sv=test&sp=rw"
    );

    expect(url).toBe(
      `${endpoint}/contentdrafts/posts/00003/post.json?sv=test&sp=rw`
    );
  });

  it("rejects path traversal in a postId", () => {
    expect(() =>
      getDraftBlobPath("../00001")
    ).toThrow("Invalid postId");
  });
});

describe("Worker URL construction", () => {
  it("maps the request path directly onto blobs, without a container segment", () => {
    expect(buildWorkerUrl("https://drafts.example.com", "posts/00001/post.json")).toBe(
      "https://drafts.example.com/posts/00001/post.json"
    );

    expect(buildWorkerUrl("https://drafts.example.com/", "media/00001/cover.webp")).toBe(
      "https://drafts.example.com/media/00001/cover.webp"
    );
  });
});
