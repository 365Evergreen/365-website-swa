import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ApiConfig } from "../config/api";

import { getDraftIndex } from "./contentIndexService";

const config: ApiConfig = {
  baseUrl: "https://editor.example.com/api",
};

const payload = {
  schemaVersion: 1,

  generatedAt: "2026-12-08",

  version: "20261208065531",

  postCount: "1",

  posts: [
    {
      id: "00001",
      title: "Example",
      status: "Draft",
      modified: "2026-12-08T07:59:55Z",
      category: null,
      slug: "example",
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getDraftIndex", () => {
  it(
    "fetches and validates the index from the drafts API",
    async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(payload), {
          status: 200,

          headers: {
            "Content-Type": "application/json",
            ETag: '"index-etag"',
          },
        })
      );

      vi.stubGlobal("fetch", fetchMock);

      const result = await getDraftIndex(
        "posts",
        undefined,
        config
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "https://editor.example.com/api/sources/posts/index",
        expect.objectContaining({
          cache: "no-cache",
          headers: expect.objectContaining({
            Accept: "application/json",
          }),
        })
      );

      expect(result.index.posts[0]?.id).toBe(
        "00001"
      );

      expect(result.etag).toBe(
        '"index-etag"'
      );
    }
  );

  it("reports a missing index clearly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 404,
        })
      )
    );

    await expect(
      getDraftIndex("posts", undefined, config)
    ).rejects.toThrow("not found");
  });
});
