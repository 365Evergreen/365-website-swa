export interface ClientPrincipal {
  userId: string | null;
  userRoles: string[];
}

/**
 * Decodes the x-ms-client-principal header that
 * Static Web Apps injects for authenticated requests.
 *
 * Returns null when the header is missing or malformed,
 * which includes requests that bypassed Easy Auth.
 */
export function parseClientPrincipal(
  headerValue: string | undefined
): ClientPrincipal | null {
  if (!headerValue) {
    return null;
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(Buffer.from(headerValue, "base64").toString("utf8"));
  } catch {
    return null;
  }

  if (typeof decoded !== "object" || decoded === null) {
    return null;
  }

  const record = decoded as Record<string, unknown>;
  const roles = record["userRoles"];

  if (!Array.isArray(roles) || !roles.every((role) => typeof role === "string")) {
    return null;
  }

  const userId = typeof record["userId"] === "string" ? record["userId"] : null;

  return {
    userId,
    userRoles: roles,
  };
}

export function isAuthenticated(principal: ClientPrincipal | null): boolean {
  return principal?.userRoles.includes("authenticated") ?? false;
}
