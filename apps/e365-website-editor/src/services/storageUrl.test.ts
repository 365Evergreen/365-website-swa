import {
  describe,
  expect,
  it,
} from "vitest";

import { buildApiUrl } from "./storageUrl";

import { getDraftApiPath } from "./blobService";

describe("API URL construction", () => {
  it("builds the draft index URL", () => {
    expect(
      buildApiUrl("/api", "sources/posts/index")
    ).toBe("/api/sources/posts/index");
  });

  it("strips trailing slashes from the base URL", () => {
    expect(
      buildApiUrl("https://editor.example.com/api/", "sources/posts/index")
    ).toBe("https://editor.example.com/api/sources/posts/index");
  });

  it("builds a source- and postId-based draft path", () => {
    expect(
      getDraftApiPath("posts", "00001")
    ).toBe(
      "sources/posts/posts/00001"
    );
  });

  it("builds the complete draft URL", () => {
    expect(
      buildApiUrl("/api", getDraftApiPath("posts", "00003"))
    ).toBe(
      "/api/sources/posts/posts/00003"
    );
  });

  it("encodes path segments", () => {
    expect(
      buildApiUrl("/api", "sources/posts/posts/00001/media/cover%20image.webp")
    ).toBe(
      "/api/sources/posts/posts/00001/media/cover%2520image.webp"
    );
  });

  it("rejects path traversal in a source key", () => {
    expect(() =>
      getDraftApiPath("../posts", "00001")
    ).toThrow("Invalid source");
  });

  it("rejects path traversal in a postId", () => {
    expect(() =>
      getDraftApiPath("posts", "../00001")
    ).toThrow("Invalid postId");
  });
});
