export interface StorageConfig {
  endpoint: string;
  draftIndexBlobPath: string;
  mediaPathPrefix: string;
}

export interface EntraConfig {
  clientId: string;
  tenantId: string;
  redirectUri: string | null;
}

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export const storageConfig: StorageConfig = {
  // The drafts worker proxies the private contentdrafts/media containers.
  endpoint: withoutTrailingSlash(
    import.meta.env.VITE_AZURE_STORAGE_ENDPOINT ??
      "https://drafts.365evergreen.com"
  ),

  draftIndexBlobPath:
    import.meta.env.VITE_DRAFT_INDEX_BLOB_PATH ??
    "posts/index.json",

  // The worker routes /media/* to the media container.
  mediaPathPrefix:
    import.meta.env.VITE_MEDIA_PATH_PREFIX ??
    "media",
};

export const entraConfig: EntraConfig = {
  clientId: import.meta.env.VITE_ENTRA_CLIENT_ID ?? "",
  tenantId: import.meta.env.VITE_ENTRA_TENANT_ID ?? "",
  redirectUri: import.meta.env.VITE_ENTRA_REDIRECT_URI ?? null,
};
