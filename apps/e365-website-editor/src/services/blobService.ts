import { apiConfig, type ApiConfig } from "../config/api";

import type { PostContent } from "../types/content";
import { postContentSchema } from "../lib/contentSchema";

import {
  BlobRequestError,
  describeHttpFailure,
} from "./httpErrors";

import {
  assertSafeSegment,
  buildApiUrl,
} from "./storageUrl";

export interface DraftDocument<T> {
  content: T;
  etag: string;
}

/**
 * Returns the API path of a post.
 */
export function getDraftApiPath(
  postId: string
): string {
  assertSafeSegment(postId, "postId");

  return `posts/${postId}`;
}

/**
 * Retrieves an existing draft from the drafts API,
 * which reads it from the SharePoint drafts library.
 */
export async function getDraft(
  postId: string,
  signal?: AbortSignal,
  config: ApiConfig = apiConfig
): Promise<DraftDocument<PostContent>> {
  const url = buildApiUrl(
    config.baseUrl,
    getDraftApiPath(postId)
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
      "The drafts API did not return an ETag for the draft"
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
  config: ApiConfig = apiConfig
): Promise<string> {
  if (content.postId !== postId) {
    throw new Error(
      "postId is immutable and must match the editor route"
    );
  }

  const url = buildApiUrl(
    config.baseUrl,
    getDraftApiPath(postId)
  );

  const response = await fetch(url, {
    method: "PUT",

    headers: {
      "Content-Type": "application/json",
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
      "Save succeeded but the drafts API returned no ETag"
    );
  }

  return newEtag;
}
