export interface ApiConfig {
  baseUrl: string;
}

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export const apiConfig: ApiConfig = {
  baseUrl: withoutTrailingSlash(
    import.meta.env.VITE_API_BASE_URL ?? "/api"
  ),
};
