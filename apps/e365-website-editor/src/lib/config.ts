export interface AppConfig {
  apiBaseUrl: string;
  maxMediaBytes: number;
}

const DEFAULT_MAX_MEDIA_BYTES = 10 * 1024 * 1024;

export function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function readConfig(env: ImportMetaEnv = import.meta.env): AppConfig {
  const apiBaseUrl = normalizeBaseUrl(env.VITE_CONTENT_API_URL ?? '');
  if (!apiBaseUrl) {
    throw new Error('VITE_CONTENT_API_URL is required. Copy .env.example to .env.local.');
  }

  const configuredLimit = Number(env.VITE_MAX_MEDIA_BYTES ?? DEFAULT_MAX_MEDIA_BYTES);
  const maxMediaBytes = Number.isFinite(configuredLimit) && configuredLimit > 0
    ? configuredLimit
    : DEFAULT_MAX_MEDIA_BYTES;

  return { apiBaseUrl, maxMediaBytes };
}
