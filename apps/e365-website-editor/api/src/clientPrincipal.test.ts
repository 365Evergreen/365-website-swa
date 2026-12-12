import { describe, expect, it } from "vitest";

import { isAuthenticated, parseClientPrincipal } from "./clientPrincipal.js";

function principalHeader(payload: unknown): string {
  return Buffer.from(JSON.stringify(payload)).toString("base64");
}

describe("parseClientPrincipal", () => {
  it("decodes an authenticated Easy Auth principal", () => {
    const header = principalHeader({
      userId: "abc123",
      userRoles: ["authenticated"],
    });

    const principal = parseClientPrincipal(header);

    expect(principal).toEqual({
      userId: "abc123",
      userRoles: ["authenticated"],
    });
    expect(isAuthenticated(principal)).toBe(true);
  });

  it("identifies anonymous callers", () => {
    const header = principalHeader({ userRoles: ["anonymous"] });

    expect(isAuthenticated(parseClientPrincipal(header))).toBe(false);
  });

  it("rejects a missing header", () => {
    expect(parseClientPrincipal(undefined)).toBeNull();
  });

  it("rejects malformed payloads", () => {
    expect(parseClientPrincipal("not-base64-json!")).toBeNull();
    expect(
      parseClientPrincipal(principalHeader({ userRoles: "authenticated" }))
    ).toBeNull();
    expect(parseClientPrincipal(principalHeader([1, 2, 3]))).toBeNull();
  });
});
