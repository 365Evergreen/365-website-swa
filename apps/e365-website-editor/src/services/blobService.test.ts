import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiConfig } from "../config/api";
import { getDraft, saveDraft } from "./blobService";

const config: ApiConfig = {
  baseUrl: "https://editor.example.com/api",
};
const post = {
  postId: "00001", title: "An article", slug: "an-article", category: "Copilot", featuredImage: "cover.webp",
  workflowMetadata: { keep: true },
  Blocks: [
    { type: "paragraph", content: [{ type: "text", text: "First block" }] },
    { type: "image", attrs: { src: "https://example.com/image.webp", alt: "An image", width: 640 } },
    { type: "paragraph", content: [{ type: "text", text: "Third block" }] },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe("draft block persistence", () => {
  it.each([
    post.Blocks,
    { type: "doc", content: post.Blocks },
    JSON.stringify({ type: "doc", content: post.Blocks }),
  ])("loads arrays and legacy documents as individual block objects", async (Blocks) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...post, Blocks }), {
      headers: { ETag: '"loaded"' },
    })));
    const result = await getDraft("posts", "00001", undefined, config);
    expect(result).toEqual({ content: post, etag: '"loaded"' });
  });

  it("reads the draft from the source-scoped drafts API", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify(post), {
      headers: { ETag: '"loaded"' },
    }));
    vi.stubGlobal("fetch", fetch);
    await getDraft("posts", "00001", undefined, config);
    expect(fetch.mock.calls[0]?.[0]).toBe("https://editor.example.com/api/sources/posts/posts/00001");
  });

  it("writes the whole post with an array, nested block objects, metadata, and the original ETag", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(null, { headers: { ETag: '"saved"' } }));
    vi.stubGlobal("fetch", fetch);
    expect(await saveDraft("posts", "00001", post, '"loaded"', config)).toBe('"saved"');
    const request = fetch.mock.calls[0]?.[1];
    if (!request) throw new Error("Expected a draft save request.");
    expect(request.headers).toMatchObject({ "If-Match": '"loaded"' });
    expect(JSON.parse(String(request.body))).toEqual(post);
    expect(Array.isArray(JSON.parse(String(request.body)).Blocks)).toBe(true);
  });

  it("does not overwrite a concurrent edit", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 412 })));
    await expect(saveDraft("posts", "00001", post, '"old"', config)).rejects.toThrow("Reload before saving");
  });
});
