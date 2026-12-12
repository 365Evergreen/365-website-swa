import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { readGraphConfig } from "../config.js";
import { getDriveId, putDriveItemContent } from "../graph.js";
import { errorResponse, requireUser } from "../http.js";
import { mediaItemPath } from "../paths.js";

const MAX_MEDIA_BYTES = 4 * 1024 * 1024;

export async function uploadMedia(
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

    const contentLength = Number(request.headers.get("Content-Length") ?? "0");

    if (Number.isFinite(contentLength) && contentLength > MAX_MEDIA_BYTES) {
      return {
        status: 413,
        jsonBody: { error: "The file exceeds the 4 MB media limit." },
      };
    }

    const contentType =
      request.headers.get("Content-Type") ?? "application/octet-stream";

    if (!request.body) {
      return {
        status: 400,
        jsonBody: { error: "The media upload body is empty." },
      };
    }

    const etag = await putDriveItemContent(
      config,
      driveId,
      itemPath,
      request.body,
      contentType
    );

    return {
      status: 200,
      headers: { ETag: etag },
      jsonBody: { filename },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("uploadMedia", {
  methods: ["PUT"],
  route: "posts/{postId}/media/{filename}",
  authLevel: "anonymous",
  handler: uploadMedia,
});
