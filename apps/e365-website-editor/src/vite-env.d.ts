/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AZURE_STORAGE_ENDPOINT?: string;
  readonly VITE_DRAFT_CONTAINER?: string;
  readonly VITE_DRAFT_INDEX_BLOB_PATH?: string;
  readonly VITE_MEDIA_PATH_PREFIX?: string;
  readonly VITE_ENTRA_CLIENT_ID?: string;
  readonly VITE_ENTRA_TENANT_ID?: string;
  readonly VITE_ENTRA_REDIRECT_URI?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
