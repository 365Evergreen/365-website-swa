import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";

import { readGraphConfig } from "../config.js";
import { getDriveId, getDriveItemContent, getDriveItemMeta, GraphRequestError } from "../graph.js";
import { errorResponse, requireUser } from "../http.js";
import { indexItemPath } from "../paths.js";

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
    const driveId = await getDriveId(config);
    const itemPath = indexItemPath(config.rootPath);

    const meta = await getDriveItemMeta(config, driveId, itemPath);

    if (!meta) {
      throw new GraphRequestError("The draft index does not exist yet", 404);
    }

    const content = await getDriveItemContent(config, driveId, itemPath);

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
  route: "index",
  authLevel: "anonymous",
  handler: contentIndex,
});
