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
import { draftItemPath } from "../paths.js";
import { resolveSource } from "../sources.js";

export async function getDraft(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireUser(request);

  if (denied) {
    return denied;
  }

  try {
    const config = readGraphConfig();
    const postId = request.params.postId!;
    const resolution = await resolveSource(config, request.params.source!);
    const itemPath = draftItemPath(resolution.source.rootPath, postId);

    const meta = await getDriveItemMeta(
      config,
      resolution.driveId,
      itemPath
    );

    if (!meta) {
      throw new GraphRequestError("Draft not found", 404);
    }

    const content = await getDriveItemContent(
      config,
      resolution.driveId,
      itemPath
    );

    if (!content.ok) {
      throw new GraphRequestError(
        "Unable to read the draft document",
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

app.http("getDraft", {
  methods: ["GET"],
  route: "sources/{source}/posts/{postId}",
  authLevel: "anonymous",
  handler: getDraft,
});
