import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { StorageConfig } from "../config/storage";

import { getDraftIndex } from "./contentIndexService";

vi.mock("./authService", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ Authorization: "Bearer test" }),
}));

const config: StorageConfig = {
  endpoint: "https://drafts.example.com",

  draftIndexBlobPath: "posts/index.json",

  mediaPathPrefix: "media",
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
    "fetches and validates contentdrafts/posts/index.json",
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
        undefined,
        config
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "https://drafts.example.com/posts/index.json",
        expect.objectContaining({
          cache: "no-cache",
          headers: expect.objectContaining({
            Authorization: "Bearer test",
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
      getDraftIndex(undefined, config)
    ).rejects.toThrow("blob not found");
  });
});
