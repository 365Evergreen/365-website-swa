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
      buildApiUrl("/api", "index")
    ).toBe("/api/index");
  });

  it("strips trailing slashes from the base URL", () => {
    expect(
      buildApiUrl("https://editor.example.com/api/", "index")
    ).toBe("https://editor.example.com/api/index");
  });

  it("builds a postId-based draft path", () => {
    expect(
      getDraftApiPath("00001")
    ).toBe(
      "posts/00001"
    );
  });

  it("builds the complete draft URL", () => {
    expect(
      buildApiUrl("/api", getDraftApiPath("00003"))
    ).toBe(
      "/api/posts/00003"
    );
  });

  it("encodes path segments", () => {
    expect(
      buildApiUrl("/api", "posts/00001/media/cover%20image.webp")
    ).toBe(
      "/api/posts/00001/media/cover%2520image.webp"
    );
  });

  it("rejects path traversal in a postId", () => {
    expect(() =>
      getDraftApiPath("../00001")
    ).toThrow("Invalid postId");
  });
});
