/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AZURE_STORAGE_ENDPOINT?: string;
  readonly VITE_DRAFT_CONTAINER?: string;
  readonly VITE_DRAFT_INDEX_BLOB_PATH?: string;
  readonly VITE_AZURE_DRAFTS_SAS?: string;
  readonly VITE_MEDIA_CONTAINER?: string;
  readonly VITE_AZURE_MEDIA_SAS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
