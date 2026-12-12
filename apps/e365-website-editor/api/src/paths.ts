const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

const SAFE_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function assertSafeSegment(value: string, label: string): void {
  if (!SAFE_SEGMENT.test(value)) {
    throw new Error(`Invalid ${label}`);
  }
}

export function assertSafeFilename(value: string, label: string): void {
  if (
    !SAFE_FILENAME.test(value) ||
    value === "." ||
    value === ".." ||
    value.length > 255
  ) {
    throw new Error(`Invalid ${label}`);
  }
}

/**
 * Returns the library-relative path of a draft document:
 * {root}/{postId}/post.json
 */
export function draftItemPath(rootPath: string, postId: string): string {
  assertSafeSegment(postId, "postId");

  return `${rootPath}/${postId}/post.json`;
}

/**
 * Returns the library-relative path of a media file.
 * Media lives in the same folder as the post it belongs to.
 */
export function mediaItemPath(
  rootPath: string,
  postId: string,
  filename: string
): string {
  assertSafeSegment(postId, "postId");
  assertSafeFilename(filename, "media filename");

  return `${rootPath}/${postId}/${filename}`;
}

/**
 * Returns the library-relative path of the generated draft index.
 */
export function indexItemPath(rootPath: string): string {
  return `${rootPath}/index.json`;
}
