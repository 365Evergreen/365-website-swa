import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { readGraphConfig } from "../config.js";
import {
  getDriveItemContent,
  getDriveItemMeta,
  GraphRequestError,
} from "../graph.js";
import { errorResponse, requireUser } from "../http.js";
import { indexItemPath } from "../paths.js";
import { resolveSource } from "../sources.js";

export async function contentIndex(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireUser(request);

  if (denied) {
    return denied;
  }

  try {
    const config = readGraphConfig();
    const resolution = await resolveSource(config, request.params.source!);
    const itemPath = indexItemPath(resolution.source.rootPath);

    const meta = await getDriveItemMeta(
      config,
      resolution.driveId,
      itemPath
    );

    if (!meta) {
      throw new GraphRequestError("The draft index does not exist yet", 404);
    }

    const content = await getDriveItemContent(
      config,
      resolution.driveId,
      itemPath
    );

    if (!content.ok) {
      throw new GraphRequestError(
        "Unable to read the draft index",
        content.status
      );
    }

    return {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ETag: meta.etag,
        "Cache-Control": "no-store",
      },
      body: content.body,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("contentIndex", {
  methods: ["GET"],
  route: "sources/{source}/index",
  authLevel: "anonymous",
  handler: contentIndex,
});
