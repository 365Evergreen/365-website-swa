import {
  storageConfig,
  type StorageConfig,
} from "../config/storage";

import {
  parseContentIndex,
  type ContentIndex,
} from "../types/contentIndex";

import {
  BlobRequestError,
  describeHttpFailure,
} from "./httpErrors";

import { buildBlobUrl } from "./storageUrl";

export interface LoadedContentIndex {
  index: ContentIndex;
  etag: string | null;
  loadedAt: Date;
}

export async function getDraftIndex(
  signal?: AbortSignal,
  config: StorageConfig = storageConfig
): Promise<LoadedContentIndex> {
  const url = buildBlobUrl(
    config.endpoint,
    config.draftContainer,
    config.draftIndexBlobPath,
    config.draftsSas
  );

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

export function getContentIndex(arg0: string) {
  throw new Error("Function not implemented.");
}
