import { apiConfig, type ApiConfig } from "../config/api";
import { BlobRequestError, describeHttpFailure } from "./httpErrors.js";
import { buildApiUrl } from "./storageUrl.js";

export interface ContentSource {
  key: string;
  displayName: string;
  driveName: string;
  rootPath: string;
  enabled: boolean;
}

export interface SourcesConfig {
  schemaVersion: 1;
  sources: ContentSource[];
}

export interface CurrentUser {
  userId: string | null;
  roles: string[];
}

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.roles.includes("admin") ?? false;
}

async function requestJson<T>(
  url: string,
  init: RequestInit,
  operation: string
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    throw new BlobRequestError(
      describeHttpFailure(operation, response),
      response.status
    );
  }

  return response.json() as Promise<T>;
}

export async function getSources(
  config: ApiConfig = apiConfig
): Promise<ContentSource[]> {
  const payload = await requestJson<SourcesConfig>(
    buildApiUrl(config.baseUrl, "sources"),
    { method: "GET", cache: "no-cache" },
    "Unable to load content sources"
  );

  return payload.sources;
}

export async function saveSource(
  source: ContentSource,
  config: ApiConfig = apiConfig
): Promise<ContentSource[]> {
  const payload = await requestJson<SourcesConfig>(
    buildApiUrl(config.baseUrl, `sources/${source.key}`),
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(source),
    },
    "Unable to save the content source"
  );

  return payload.sources;
}

export async function deleteSource(
  key: string,
  config: ApiConfig = apiConfig
): Promise<ContentSource[]> {
  const payload = await requestJson<SourcesConfig>(
    buildApiUrl(config.baseUrl, `sources/${key}`),
    { method: "DELETE" },
    "Unable to delete the content source"
  );

  return payload.sources;
}

export async function getCurrentUser(
  config: ApiConfig = apiConfig
): Promise<CurrentUser> {
  return requestJson<CurrentUser>(
    buildApiUrl(config.baseUrl, "me"),
    { method: "GET", cache: "no-store" },
    "Unable to load the signed-in user"
  );
}
