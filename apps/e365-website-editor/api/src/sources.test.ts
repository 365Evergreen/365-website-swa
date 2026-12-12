import { describe, expect, it } from "vitest";

import {
  SourcesConfigError,
  validateSource,
} from "./sources.js";

function baseSource(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    key: "posts",
    displayName: "Posts",
    driveName: "Posts",
    rootPath: "posts",
    enabled: true,
    ...overrides,
  };
}

describe("validateSource", () => {
  it("accepts a well-formed source and fills defaults", () => {
    expect(validateSource(baseSource({ enabled: undefined }))).toEqual(
      baseSource({ enabled: true })
    );
  });

  it("normalizes a root path", () => {
    expect(validateSource(baseSource({ rootPath: "/posts/" })).rootPath).toBe(
      "posts"
    );
  });

  it("accepts an empty root path", () => {
    expect(validateSource(baseSource({ rootPath: "" })).rootPath).toBe("");
  });

  it("rejects traversal in a root path", () => {
    expect(() => validateSource(baseSource({ rootPath: "../secret" }))).toThrow(
      SourcesConfigError
    );
  });

  it("rejects an invalid key", () => {
    expect(() => validateSource(baseSource({ key: "a/b" }))).toThrow(
      SourcesConfigError
    );
    expect(() => validateSource(baseSource({ key: "" }))).toThrow(
      SourcesConfigError
    );
    expect(() =>
      validateSource(baseSource({ key: "x".repeat(65) }))
    ).toThrow(SourcesConfigError);
  });

  it("rejects missing or oversized display names", () => {
    expect(() => validateSource(baseSource({ displayName: "" }))).toThrow(
      SourcesConfigError
    );
    expect(() =>
      validateSource(baseSource({ displayName: "x".repeat(101) }))
    ).toThrow(SourcesConfigError);
  });

  it("rejects missing drive names", () => {
    expect(() => validateSource(baseSource({ driveName: "" }))).toThrow(
      SourcesConfigError
    );
  });

  it("rejects non-object payloads", () => {
    expect(() => validateSource(null)).toThrow(SourcesConfigError);
    expect(() => validateSource("posts")).toThrow(SourcesConfigError);
  });
});
