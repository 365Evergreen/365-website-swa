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
import { mediaItemPath } from "../paths.js";
import { resolveSource } from "../sources.js";

export async function getMedia(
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
    const filename = request.params.filename!;
    const resolution = await resolveSource(config, request.params.source!);
    const itemPath = mediaItemPath(
      resolution.source.rootPath,
      postId,
      filename
    );

    const meta = await getDriveItemMeta(
      config,
      resolution.driveId,
      itemPath
    );

    if (!meta) {
      throw new GraphRequestError("Media file not found", 404);
    }

    const content = await getDriveItemContent(
      config,
      resolution.driveId,
      itemPath
    );

    if (!content.ok) {
      throw new GraphRequestError(
        "Unable to read the media file",
        content.status
      );
    }

    return {
      status: 200,
      headers: {
        "Content-Type": meta.contentType,
        "Cache-Control": "private, max-age=300",
      },
      body: content.body,
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("getMedia", {
  methods: ["GET"],
  route: "sources/{source}/posts/{postId}/media/{filename}",
  authLevel: "anonymous",
  handler: getMedia,
});
