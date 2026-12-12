import type { GraphConfig } from "./config.js";
import {
  getDriveId,
  getDriveIdByName,
  getDriveItemContent,
  getDriveItemMeta,
  GraphRequestError,
  putDriveItemContent,
} from "./graph.js";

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

const MAX_SOURCES = 50;

export class SourcesConfigError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "SourcesConfigError";
  }
}

const ROOT_SEGMENT = /^[A-Za-z0-9._-]+$/;

function normalizeRootPath(value: string): string {
  const clean = value.replace(/^\/+|\/+$/g, "");

  if (!clean) {
    return "";
  }

  if (
    clean
      .split("/")
      .some((segment) => !segment || segment === "." || segment === ".." || !ROOT_SEGMENT.test(segment))
  ) {
    throw new SourcesConfigError("Invalid rootPath", 400);
  }

  return clean;
}

export function validateSource(input: unknown): ContentSource {
  if (typeof input !== "object" || input === null) {
    throw new SourcesConfigError("A content source object is required", 400);
  }

  const record = input as Record<string, unknown>;
  const key = typeof record["key"] === "string" ? record["key"].trim() : "";

  if (!/^[A-Za-z0-9_-]{1,64}$/.test(key)) {
    throw new SourcesConfigError(
      "A source key of 1-64 letters, digits, hyphens, or underscores is required",
      400
    );
  }

  const displayName =
    typeof record["displayName"] === "string" ? record["displayName"].trim() : "";

  if (!displayName || displayName.length > 100) {
    throw new SourcesConfigError(
      "A displayName of 1-100 characters is required",
      400
    );
  }

  const driveName =
    typeof record["driveName"] === "string" ? record["driveName"].trim() : "";

  if (!driveName || driveName.length > 100) {
    throw new SourcesConfigError(
      "A driveName of 1-100 characters is required",
      400
    );
  }

  const rootPath = normalizeRootPath(
    typeof record["rootPath"] === "string" ? record["rootPath"] : ""
  );

  return {
    key,
    displayName,
    driveName,
    rootPath,
    enabled: record["enabled"] !== false,
  };
}

function seedFromEnv(config: GraphConfig): SourcesConfig {
  return {
    schemaVersion: 1,
    sources: [
      {
        key: "posts",
        displayName: "Posts",
        driveName: config.driveName,
        rootPath: config.rootPath,
        enabled: true,
      },
    ],
  };
}

async function readSourcesConfig(
  config: GraphConfig,
  driveId: string
): Promise<SourcesConfig> {
  const meta = await getDriveItemMeta(config, driveId, config.configPath);

  if (!meta) {
    return seedFromEnv(config);
  }

  const content = await getDriveItemContent(config, driveId, config.configPath);

  if (!content.ok) {
    throw new GraphRequestError(
      "Unable to read the content sources configuration",
      content.status
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(await content.text());
  } catch {
    throw new SourcesConfigError(
      "The content sources configuration is not valid JSON",
      500
    );
  }

  const record = (parsed ?? {}) as Record<string, unknown>;

  if (record["schemaVersion"] !== 1 || !Array.isArray(record["sources"])) {
    throw new SourcesConfigError(
      "The content sources configuration has an unsupported shape",
      500
    );
  }

  const sources = (record["sources"] as unknown[]).map(validateSource);

  const keys = new Set<string>();

  for (const source of sources) {
    if (keys.has(source.key)) {
      throw new SourcesConfigError(
        `Duplicate content source key: ${source.key}`,
        500
      );
    }

    keys.add(source.key);
  }

  return { schemaVersion: 1, sources };
}

async function writeSourcesConfig(
  config: GraphConfig,
  driveId: string,
  sourcesConfig: SourcesConfig
): Promise<void> {
  await putDriveItemContent(
    config,
    driveId,
    config.configPath,
    JSON.stringify(sourcesConfig, null, 2),
    "application/json"
  );
}

/**
 * Returns the default-config drive that holds the sources configuration.
 */
export async function getSourcesConfigDriveId(config: GraphConfig): Promise<string> {
  return getDriveId(config);
}

export async function listSources(config: GraphConfig): Promise<SourcesConfig> {
  const driveId = await getSourcesConfigDriveId(config);
  return readSourcesConfig(config, driveId);
}

export async function saveSource(
  config: GraphConfig,
  source: ContentSource
): Promise<SourcesConfig> {
  const driveId = await getSourcesConfigDriveId(config);
  const sourcesConfig = await readSourcesConfig(config, driveId);

  const existingIndex = sourcesConfig.sources.findIndex(
    (candidate) => candidate.key === source.key
  );

  if (existingIndex >= 0) {
    sourcesConfig.sources[existingIndex] = source;
  } else {
    if (sourcesConfig.sources.length >= MAX_SOURCES) {
      throw new SourcesConfigError(
        `At most ${MAX_SOURCES} content sources are supported`,
        400
      );
    }

    sourcesConfig.sources.push(source);
  }

  await writeSourcesConfig(config, driveId, sourcesConfig);

  return sourcesConfig;
}

export async function deleteSource(
  config: GraphConfig,
  key: string
): Promise<SourcesConfig> {
  const driveId = await getSourcesConfigDriveId(config);
  const sourcesConfig = await readSourcesConfig(config, driveId);

  const nextSources = sourcesConfig.sources.filter(
    (candidate) => candidate.key !== key
  );

  if (nextSources.length === sourcesConfig.sources.length) {
    throw new SourcesConfigError(`Unknown content source: ${key}`, 404);
  }

  const nextConfig: SourcesConfig = {
    schemaVersion: 1,
    sources: nextSources,
  };

  await writeSourcesConfig(config, driveId, nextConfig);

  return nextConfig;
}

export interface ResolvedSource {
  source: ContentSource;
  driveId: string;
}

/**
 * Resolves a content source by key, including its drive.
 * Throws a SourcesConfigError for unknown or disabled sources.
 */
export async function resolveSource(
  config: GraphConfig,
  key: string
): Promise<ResolvedSource> {
  const sourcesConfig = await listSources(config);
  const source = sourcesConfig.sources.find((candidate) => candidate.key === key);

  if (!source) {
    throw new SourcesConfigError(`Unknown content source: ${key}`, 404);
  }

  if (!source.enabled) {
    throw new SourcesConfigError(
      `Content source "${key}" is disabled`,
      404
    );
  }

  const driveId = await getDriveIdByName(config, source.driveName);

  return { source, driveId };
}
