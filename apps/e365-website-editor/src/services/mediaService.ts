import { apiConfig, type ApiConfig } from "../config/api";
import { BlobRequestError, describeHttpFailure } from "./httpErrors";
import { assertSafeSegment, buildApiUrl } from "./storageUrl";

export function getMediaApiPath(
  postId: string,
  filename: string,
): string {
  assertSafeSegment(postId, "postId");
  if (!filename || filename.includes("/") || filename === "." || filename === "..") {
    throw new Error("Invalid media filename");
  }
  return `posts/${postId}/media/${filename}`;
}

export function getMediaUrl(
  postId: string,
  filename: string,
  config: ApiConfig = apiConfig,
): string {
  // Media is served by the drafts API, which is same-origin and protected by
  // SWA authentication, so it works in <img> tags without any tokens.
  return buildApiUrl(config.baseUrl, getMediaApiPath(postId, filename));
}

export async function uploadMedia(
  postId: string,
  file: File,
  config: ApiConfig = apiConfig,
): Promise<void> {
  const url = getMediaUrl(postId, file.name, config);

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });

  if (!response.ok) {
    throw new BlobRequestError(
      describeHttpFailure("Unable to upload media", response),
      response.status,
    );
  }
}
