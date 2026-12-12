const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

export function assertSafeSegment(value: string, label: string): void {
  if (!SAFE_SEGMENT.test(value)) {
    throw new Error(`Invalid ${label}`);
  }
}

export function encodeApiPath(path: string): string {
  const cleanPath = path.replace(/^\/+|\/+$/g, "");
  if (!cleanPath || cleanPath.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid API path");
  }

  return cleanPath.split("/").map(encodeURIComponent).join("/");
}

export function buildApiUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${encodeApiPath(path)}`;
}

export type Doc = Record<string, unknown>;
