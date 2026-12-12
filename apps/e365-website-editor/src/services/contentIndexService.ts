import { apiConfig, type ApiConfig } from "../config/api";

import {
  parseContentIndex,
  type ContentIndex,
} from "../types/contentIndex";

import {
  BlobRequestError,
  describeHttpFailure,
} from "./httpErrors";

import { buildApiUrl } from "./storageUrl";

export interface LoadedContentIndex {
  index: ContentIndex;
  etag: string | null;
  loadedAt: Date;
}

export async function getDraftIndex(
  source: string,
  signal?: AbortSignal,
  config: ApiConfig = apiConfig
): Promise<LoadedContentIndex> {
  const url = buildApiUrl(config.baseUrl, `sources/${source}/index`);

  const response = await fetch(url, {
    method: "GET",

    headers: {
      Accept: "application/json",
    },

    cache: "no-cache",

    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw new BlobRequestError(
      describeHttpFailure(
        "Unable to load draft index",
        response
      ),
      response.status
    );
  }

  let input: unknown;

  try {
    input = await response.json();
  } catch {
    throw new Error(
      "The draft index is not valid JSON"
    );
  }

  return {
    index: parseContentIndex(input),
    etag: response.headers.get("ETag"),
    loadedAt: new Date(),
  };
}
