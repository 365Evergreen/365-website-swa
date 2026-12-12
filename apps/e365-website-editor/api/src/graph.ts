import { ClientSecretCredential } from "@azure/identity";

import type { GraphConfig } from "./config.js";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";
const GRAPH_SCOPE = "https://graph.microsoft.com/.default";
const DRIVE_NAME_CACHE_TTL_MS = 30 * 60 * 1000;

export class GraphRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "GraphRequestError";
  }
}

let credential: ClientSecretCredential | null = null;
let cachedToken: { token: string; expiresAt: number } | null = null;
const driveIdCaches = new Map<
  string,
  { driveId: string; resolvedAt: number }
>();

function getCredential(config: GraphConfig): ClientSecretCredential {
  if (!credential) {
    credential = new ClientSecretCredential(
      config.tenantId,
      config.clientId,
      config.clientSecret
    );
  }

  return credential;
}

async function getAccessToken(config: GraphConfig): Promise<string> {
  const now = Date.now();

  if (cachedToken && cachedToken.expiresAt > now + 60_000) {
    return cachedToken.token;
  }

  const tokenResponse = await getCredential(config).getToken(GRAPH_SCOPE);

  if (!tokenResponse) {
    throw new GraphRequestError("Unable to acquire a Graph access token", 500);
  }

  cachedToken = {
    token: tokenResponse.token,
    expiresAt: tokenResponse.expiresOnTimestamp,
  };

  return cachedToken.token;
}

/**
 * Performs a Graph API request with Authorization attached,
 * retrying throttled responses according to Retry-After.
 */
export async function graphFetch(
  config: GraphConfig,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const url = `${GRAPH_BASE}${path}`;
  const maxAttempts = 3;
  let lastResponse: Response | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const token = await getAccessToken(config);

    lastResponse = await fetch(url, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    });

    if (lastResponse.status === 429 || lastResponse.status === 503) {
      if (attempt === maxAttempts) {
        break;
      }

      const retryAfterSeconds = Number(
        lastResponse.headers.get("Retry-After") ?? "2"
      );
      const delayMs = Number.isFinite(retryAfterSeconds)
        ? Math.max(retryAfterSeconds, 1) * 1000
        : 2000;

      await sleep(delayMs);
      continue;
    }

    return lastResponse;
  }

  return lastResponse!;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Resolves a document library drive by name on the configured site.
 * Results are cached briefly to avoid a lookup per request.
 */
export async function getDriveIdByName(
  config: GraphConfig,
  driveName: string
): Promise<string> {
  const cacheKey = driveName.toLowerCase();
  const cached = driveIdCaches.get(cacheKey);

  if (cached && Date.now() - cached.resolvedAt < DRIVE_NAME_CACHE_TTL_MS) {
    return cached.driveId;
  }

  const response = await graphFetch(config, `/sites/${config.siteId}/drives`);

  if (!response.ok) {
    throw new GraphRequestError(
      "Unable to resolve the drafts document library",
      response.status
    );
  }

  const payload = (await response.json()) as {
    value?: Array<{ id?: string; name?: string; driveType?: string }>;
  };

  const drive = payload.value?.find(
    (candidate) =>
      candidate.name === driveName &&
      candidate.driveType === "documentLibrary"
  );

  if (!drive?.id) {
    throw new GraphRequestError(
      `No document library named "${driveName}" exists on the drafts site`,
      500
    );
  }

  driveIdCaches.set(cacheKey, {
    driveId: drive.id,
    resolvedAt: Date.now(),
  });

  return drive.id;
}

/**
 * Resolves the default drive (env-configured id or library name).
 */
export async function getDriveId(config: GraphConfig): Promise<string> {
  if (config.driveId) {
    return config.driveId;
  }

  return getDriveIdByName(config, config.driveName);
}

function encodeItemPath(itemPath: string): string {
  return itemPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function itemEndpoint(driveId: string, itemPath: string): string {
  return `/drives/${driveId}/root:/${encodeItemPath(itemPath)}`;
}

/**
 * Returns the drive item metadata (including eTag) for a path.
 * Returns null when the item does not exist.
 */
export async function getDriveItemMeta(
  config: GraphConfig,
  driveId: string,
  itemPath: string
): Promise<{ etag: string; contentType: string } | null> {
  const response = await graphFetch(
    config,
    itemEndpoint(driveId, itemPath),
    { headers: { Accept: "application/json" } }
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new GraphRequestError(
      `Unable to read metadata for ${itemPath}`,
      response.status
    );
  }

  const payload = (await response.json()) as {
    eTag?: string;
    file?: { mimeType?: string };
  };

  return {
    etag: payload.eTag ?? "",
    contentType: payload.file?.mimeType ?? "application/octet-stream",
  };
}

/**
 * Returns the content of a drive item as a Response for streaming.
 */
export async function getDriveItemContent(
  config: GraphConfig,
  driveId: string,
  itemPath: string
): Promise<Response> {
  return graphFetch(config, `${itemEndpoint(driveId, itemPath)}:/content`);
}

/**
 * Uploads content to a drive item path and returns the new eTag.
 * The simple-upload response carries the item metadata.
 */
export async function putDriveItemContent(
  config: GraphConfig,
  driveId: string,
  itemPath: string,
  body: NonNullable<RequestInit["body"]>,
  contentType: string
): Promise<string> {
  const response = await graphFetch(
    config,
    `${itemEndpoint(driveId, itemPath)}:/content`,
    {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
      },
      body,
    }
  );

  if (!response.ok) {
    throw new GraphRequestError(
      `Unable to write ${itemPath}`,
      response.status
    );
  }

  const payload = (await response.json()) as { eTag?: string };

  return payload.eTag ?? "";
}
