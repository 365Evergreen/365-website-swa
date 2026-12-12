export interface GraphConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  siteId: string;
  driveId: string | null;
  driveName: string;
  rootPath: string;
  configPath: string;
}

function readRequired(env: Record<string, string | undefined>, name: string): string {
  const value = env[name];

  if (!value || value.trim() === "") {
    throw new Error(`Missing required app setting: ${name}`);
  }

  return value.trim();
}

export function readGraphConfig(
  env: Record<string, string | undefined> = process.env
): GraphConfig {
  const rootPath = (env["GRAPH_ROOT_PATH"] ?? "posts").replace(/^\/+|\/+$/g, "");

  return {
    tenantId: readRequired(env, "AZURE_TENANT_ID"),
    clientId: readRequired(env, "AZURE_CLIENT_ID"),
    clientSecret: readRequired(env, "AZURE_CLIENT_SECRET"),
    siteId: readRequired(env, "GRAPH_SITE_ID"),
    driveId: env["GRAPH_DRIVE_ID"]?.trim() || null,
    driveName: env["GRAPH_DRIVE_NAME"]?.trim() || "Documents",
    rootPath: rootPath || "posts",
    configPath: (env["GRAPH_CONFIG_PATH"] ?? "siteconfig/content-sources.json")
      .replace(/^\/+|\/+$/g, ""),
  };
}
