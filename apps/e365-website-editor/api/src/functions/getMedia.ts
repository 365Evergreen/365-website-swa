import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { readGraphConfig } from "../config.js";
import {
  getDriveId,
  getDriveItemContent,
  getDriveItemMeta,
  GraphRequestError,
} from "../graph.js";
import { errorResponse, requireUser } from "../http.js";
import { mediaItemPath } from "../paths.js";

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
    const driveId = await getDriveId(config);
    const itemPath = mediaItemPath(config.rootPath, postId, filename);

    const meta = await getDriveItemMeta(config, driveId, itemPath);

    if (!meta) {
      throw new GraphRequestError("Media file not found", 404);
    }

    const content = await getDriveItemContent(config, driveId, itemPath);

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
  route: "posts/{postId}/media/{filename}",
  authLevel: "anonymous",
  handler: getMedia,
});
