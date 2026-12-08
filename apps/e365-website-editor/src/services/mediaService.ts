import { storageConfig, type StorageConfig } from "../config/storage";
import { BlobRequestError, describeHttpFailure } from "./httpErrors";
import { assertSafeSegment, buildBlobUrl } from "./storageUrl";

export function getMediaBlobPath(postId: string, filename: string): string {
  assertSafeSegment(postId, "postId");
  if (!filename || filename.includes("/") || filename === "." || filename === "..") {
    throw new Error("Invalid media filename");
  }
  return `${postId}/${filename}`;
}

export function getMediaUrl(
  postId: string,
  filename: string,
  config: StorageConfig = storageConfig,
): string {
  return buildBlobUrl(
    config.endpoint,
    config.mediaContainer,
    getMediaBlobPath(postId, filename),
    config.mediaSas,
  );
}

export async function uploadMedia(
  postId: string,
  file: File,
  config: StorageConfig = storageConfig,
): Promise<void> {
  const response = await fetch(getMediaUrl(postId, file.name, config), {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "x-ms-blob-content-type": file.type || "application/octet-stream",
      "x-ms-blob-type": "BlockBlob",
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
