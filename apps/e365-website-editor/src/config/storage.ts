export interface StorageConfig {
  endpoint: string;
  draftContainer: string;
  draftIndexBlobPath: string;
  draftsSas: string;
  mediaContainer: string;
  mediaSas: string;
}

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export const storageConfig: StorageConfig = {
  endpoint: withoutTrailingSlash(
    import.meta.env.VITE_AZURE_STORAGE_ENDPOINT ??
      "https://e365webstorage.blob.core.windows.net"
  ),

  draftContainer:
    import.meta.env.VITE_DRAFT_CONTAINER ??
    "contentdrafts",

  draftIndexBlobPath:
    import.meta.env.VITE_DRAFT_INDEX_BLOB_PATH ??
    "posts/index.json",

  draftsSas:
    import.meta.env.VITE_AZURE_DRAFTS_SAS ?? "",

  mediaContainer:
    import.meta.env.VITE_MEDIA_CONTAINER ??
    "media",

  mediaSas:
    import.meta.env.VITE_AZURE_MEDIA_SAS ?? "",
};
