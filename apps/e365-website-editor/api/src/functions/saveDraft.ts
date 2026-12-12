import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { readGraphConfig } from "../config.js";
import {
  getDriveId,
  getDriveItemMeta,
  GraphRequestError,
  putDriveItemContent,
} from "../graph.js";
import { errorResponse, requireUser } from "../http.js";
import { draftItemPath } from "../paths.js";

export async function saveDraft(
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
    const driveId = await getDriveId(config);
    const itemPath = draftItemPath(config.rootPath, postId);

    const ifMatch = request.headers.get("If-Match");

    if (!request.body) {
      return {
        status: 400,
        jsonBody: { error: "The draft document body is empty." },
      };
    }

    if (ifMatch) {
      const meta = await getDriveItemMeta(config, driveId, itemPath);

      if (!meta || meta.etag !== ifMatch) {
        return {
          status: 412,
          jsonBody: {
            error:
              "This draft changed after you opened it. Reload before saving again.",
          },
        };
      }
    }

    const etag = await putDriveItemContent(
      config,
      driveId,
      itemPath,
      request.body,
      "application/json"
    );

    return {
      status: 200,
      headers: {
        ETag: etag,
      },
      jsonBody: { saved: true },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("saveDraft", {
  methods: ["PUT"],
  route: "posts/{postId}",
  authLevel: "anonymous",
  handler: saveDraft,
});
