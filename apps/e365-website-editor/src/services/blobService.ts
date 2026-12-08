import {
  storageConfig,
  type StorageConfig,
} from "../config/storage";

import type { PostContent } from "../types/content";
import { postContentSchema } from "../lib/contentSchema";

import {
  BlobRequestError,
  describeHttpFailure,
} from "./httpErrors";

import {
  assertSafeSegment,
  buildBlobUrl,
} from "./storageUrl";

export interface BlobDocument<T> {
  content: T;
  etag: string;
}

/**
 * Returns the relative path of a post
 * inside the contentdrafts container.
 */
export function getDraftBlobPath(
  postId: string
): string {
  assertSafeSegment(postId, "postId");

  return `posts/${postId}/post.json`;
}

/**
 * Retrieves an existing draft from Azure Blob Storage.
 */
export async function getDraft(
  postId: string,
  signal?: AbortSignal,
  config: StorageConfig = storageConfig
): Promise<BlobDocument<PostContent>> {
  const url = buildBlobUrl(
    config.endpoint,
    config.draftContainer,
    getDraftBlobPath(postId),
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
        "Unable to load draft",
        response
      ),
      response.status
    );
  }

  const etag = response.headers.get("ETag");

  if (!etag) {
    throw new Error(
      "Azure did not return an ETag for the draft"
    );
  }

  const content = postContentSchema.parse(await response.json());

  if (content.postId !== postId) {
    throw new Error(
      `Draft identity mismatch: route ${postId} returned ${
        content.postId || "no postId"
      }`
    );
  }

  return {
    content,
    etag,
  };
}

/**
 * Saves an existing draft using optimistic concurrency.
 *
 * The If-Match header prevents overwriting a document
 * that has changed since it was retrieved.
 */
export async function saveDraft(
  postId: string,
  content: PostContent,
  etag: string,
  config: StorageConfig = storageConfig
): Promise<string> {
  if (content.postId !== postId) {
    throw new Error(
      "postId is immutable and must match the editor route"
    );
  }

  const url = buildBlobUrl(
    config.endpoint,
    config.draftContainer,
    getDraftBlobPath(postId),
    config.draftsSas
  );

  const response = await fetch(url, {
    method: "PUT",

    headers: {
      "Content-Type": "application/json",
      "x-ms-blob-content-type": "application/json",
      "x-ms-blob-type": "BlockBlob",
      "If-Match": etag,
    },

    body: JSON.stringify(postContentSchema.parse(content)),
  });

  if (response.status === 412) {
    throw new BlobRequestError(
      "This draft changed after you opened it. Reload before saving again.",
      412
    );
  }

  if (!response.ok) {
    throw new BlobRequestError(
      describeHttpFailure(
        "Unable to save draft",
        response
      ),
      response.status
    );
  }

  const newEtag = response.headers.get("ETag");

  if (!newEtag) {
    throw new Error(
      "Save succeeded but Azure returned no ETag"
    );
  }

  return newEtag;
}
