const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

export function assertSafeSegment(value: string, label: string): void {
  if (!SAFE_SEGMENT.test(value)) {
    throw new Error(`Invalid ${label}`);
  }
}

export function encodeBlobPath(path: string): string {
  const cleanPath = path.replace(/^\/+|\/+$/g, "");
  if (!cleanPath || cleanPath.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid blob path");
  }

  return cleanPath.split("/").map(encodeURIComponent).join("/");
}

export function buildBlobUrl(
  endpoint: string,
  container: string,
  blobPath: string,
  sasToken = "",
): string {
  assertSafeSegment(container, "container");
  const base = `${endpoint.replace(/\/+$/, "")}/${container}/${encodeBlobPath(blobPath)}`;
  const query = sasToken.trim().replace(/^\?/, "");
  return query ? `${base}?${query}` : base;
}

export function redactQuery(url: string): string {
  const parsed = new URL(url);
  parsed.search = "";
  return parsed.toString();
}

export type Doc = Record<string, unknown>;