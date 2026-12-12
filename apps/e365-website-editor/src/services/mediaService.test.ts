import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiConfig } from "../config/api";
import { getMediaUrl, uploadMedia } from "./mediaService";

const config: ApiConfig = {
  baseUrl: "https://editor.example.com/api",
};

afterEach(() => vi.unstubAllGlobals());

describe("media URL construction", () => {
  it("serves media through the source-scoped drafts API, same-origin", () => {
    expect(getMediaUrl("posts", "00001", "cover.webp", config)).toBe(
      "https://editor.example.com/api/sources/posts/posts/00001/media/cover.webp"
    );
  });

  it("rejects path traversal in a postId", () => {
    expect(() => getMediaUrl("posts", "../00001", "cover.webp", config)).toThrow(
      "Invalid postId"
    );
  });

  it("rejects an invalid source key", () => {
    expect(() => getMediaUrl("../pages", "00001", "cover.webp", config)).toThrow(
      "Invalid source"
    );
  });

  it("rejects invalid media filenames", () => {
    expect(() => getMediaUrl("posts", "00001", "a/b.webp", config)).toThrow(
      "Invalid media filename"
    );
  });
});

describe("uploadMedia", () => {
  it("uploads media to the post's own folder via the drafts API", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      new Response(JSON.stringify({ filename: "cover.webp" }))
    );
    vi.stubGlobal("fetch", fetch);

    const file = new File(["binary"], "cover.webp", { type: "image/webp" });
    await uploadMedia("posts", "00001", file, config);

    expect(fetch.mock.calls[0]?.[0]).toBe(
      "https://editor.example.com/api/sources/posts/posts/00001/media/cover.webp"
    );

    const request = fetch.mock.calls[0]?.[1] as RequestInit;
    expect(request.method).toBe("PUT");
    expect(request.headers).toMatchObject({ "Content-Type": "image/webp" });
  });

  it("surfaces upload failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401 }))
    );

    const file = new File(["binary"], "cover.webp", { type: "image/webp" });
    await expect(uploadMedia("posts", "00001", file, config)).rejects.toThrow(
      "sign in to continue"
    );
  });
});
