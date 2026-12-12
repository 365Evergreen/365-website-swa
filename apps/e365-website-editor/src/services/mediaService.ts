import { storageConfig, type StorageConfig } from "../config/storage";
import { BlobRequestError, describeHttpFailure } from "./httpErrors";
import { assertSafeSegment, encodeBlobPath } from "./storageUrl";

import { getAuthHeaders } from "./authService";

export function getMediaBlobPath(
  postId: string,
  filename: string,
  config: StorageConfig = storageConfig,
): string {
  assertSafeSegment(postId, "postId");
  if (!filename || filename.includes("/") || filename === "." || filename === "..") {
    throw new Error("Invalid media filename");
  }
  return `${config.mediaPathPrefix}/${postId}/${filename}`;
}

export function getMediaUrl(
  postId: string,
  filename: string,
  config: StorageConfig = storageConfig,
): string {
  // Media GETs are served publicly by the drafts worker so they work in
  // <img> tags; only uploads require the Entra bearer token.
  return `${config.endpoint.replace(/\/+$/, "")}/${encodeBlobPath(getMediaBlobPath(postId, filename, config))}`;
}

export async function uploadMedia(
  postId: string,
  file: File,
  config: StorageConfig = storageConfig,
): Promise<void> {
  const url = getMediaUrl(postId, file.name, config);

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      ...(await getAuthHeaders()),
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
