import type { HttpRequest, HttpResponseInit } from "@azure/functions";

import { isAuthenticated, parseClientPrincipal } from "./clientPrincipal.js";
import { GraphRequestError } from "./graph.js";
import { SourcesConfigError } from "./sources.js";

export function requireUser(request: HttpRequest): HttpResponseInit | null {
  const principal = parseClientPrincipal(
    request.headers.get("x-ms-client-principal") ?? undefined
  );

  if (!isAuthenticated(principal)) {
    return {
      status: 401,
      jsonBody: { error: "Sign in to work with drafts." },
    };
  }

  return null;
}

export function requireRole(
  request: HttpRequest,
  role: string
): HttpResponseInit | null {
  const denied = requireUser(request);

  if (denied) {
    return denied;
  }

  const principal = parseClientPrincipal(
    request.headers.get("x-ms-client-principal") ?? undefined
  );

  if (!principal?.userRoles.includes(role)) {
    return {
      status: 403,
      jsonBody: { error: `The ${role} role is required for this operation.` },
    };
  }

  return null;
}

function mapStatus(status: number): number {
  if (status >= 400 && status < 500) {
    return status;
  }

  return 502;
}

export function errorResponse(error: unknown): HttpResponseInit {
  if (error instanceof SourcesConfigError) {
    return {
      status: error.status,
      jsonBody: { error: error.message },
    };
  }

  if (error instanceof GraphRequestError) {
    return {
      status: mapStatus(error.status),
      jsonBody: { error: error.message },
    };
  }

  if (error instanceof Error && error.message.startsWith("Invalid ")) {
    return { status: 400, jsonBody: { error: error.message } };
  }

  if (
    error instanceof Error &&
    error.message.startsWith("Missing required app setting")
  ) {
    return {
      status: 500,
      jsonBody: { error: "The drafts API is not configured." },
    };
  }

  return {
    status: 502,
    jsonBody: { error: "The drafts storage backend rejected the request." },
  };
}
