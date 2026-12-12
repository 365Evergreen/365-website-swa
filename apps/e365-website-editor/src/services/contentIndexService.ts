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

import { buildWorkerUrl } from "./storageUrl";

import { getAuthHeaders } from "./authService";

export interface LoadedContentIndex {
  index: ContentIndex;
  etag: string | null;
  loadedAt: Date;
}

export async function getDraftIndex(
  signal?: AbortSignal,
  config: StorageConfig = storageConfig
): Promise<LoadedContentIndex> {
  const url = buildWorkerUrl(
    config.endpoint,
    config.draftIndexBlobPath
  );

  const response = await fetch(url, {
    method: "GET",

    headers: {
      Accept: "application/json",
      ...(await getAuthHeaders()),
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
