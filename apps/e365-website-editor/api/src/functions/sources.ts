import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { readGraphConfig } from "../config.js";
import { errorResponse, requireRole, requireUser } from "../http.js";
import {
  deleteSource,
  listSources,
  saveSource,
  SourcesConfigError,
  validateSource,
} from "../sources.js";

export async function getSources(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireUser(request);

  if (denied) {
    return denied;
  }

  try {
    const config = readGraphConfig();
    const sourcesConfig = await listSources(config);

    return {
      status: 200,
      jsonBody: sourcesConfig,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function putSource(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireRole(request, "admin");

  if (denied) {
    return denied;
  }

  try {
    const config = readGraphConfig();
    const key = request.params.key!;

    const body = await request.json().catch(() => null);

    const source = validateSource(
      typeof body === "object" && body !== null ? { ...(body as object), key } : null
    );

    if (source.key !== key) {
      throw new SourcesConfigError(
        "The source key in the URL must match the payload",
        400
      );
    }

    const sourcesConfig = await saveSource(config, source);

    return {
      status: 200,
      jsonBody: sourcesConfig,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function removeSource(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireRole(request, "admin");

  if (denied) {
    return denied;
  }

  try {
    const config = readGraphConfig();
    const key = request.params.key!;
    const sourcesConfig = await deleteSource(config, key);

    return {
      status: 200,
      jsonBody: sourcesConfig,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("getSources", {
  methods: ["GET"],
  route: "sources",
  authLevel: "anonymous",
  handler: getSources,
});

app.http("putSource", {
  methods: ["PUT"],
  route: "sources/{key}",
  authLevel: "anonymous",
  handler: putSource,
});

app.http("removeSource", {
  methods: ["DELETE"],
  route: "sources/{key}",
  authLevel: "anonymous",
  handler: removeSource,
});
