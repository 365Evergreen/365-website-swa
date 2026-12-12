import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";

import { parseClientPrincipal } from "../clientPrincipal.js";
import { errorResponse, requireUser } from "../http.js";

export async function me(
  request: HttpRequest,
  _context: InvocationContext
): Promise<HttpResponseInit> {
  const denied = requireUser(request);

  if (denied) {
    return denied;
  }

  try {
    const principal = parseClientPrincipal(
      request.headers.get("x-ms-client-principal") ?? undefined
    );

    return {
      status: 200,
      jsonBody: {
        userId: principal?.userId ?? null,
        roles: principal?.userRoles ?? [],
      },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

app.http("me", {
  methods: ["GET"],
  route: "me",
  authLevel: "anonymous",
  handler: me,
});
