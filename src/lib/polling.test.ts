import { describe, expect, it } from "vitest";
import { MAX_BACKOFF_SECONDS, backoffSeconds, errorCodeFor, retryAfterSeconds } from "./polling";

describe("backoffSeconds", () => {
  it("starts at 30 seconds, or the refresh if that is longer", () => {
    expect(backoffSeconds(1, 10)).toBe(30);
    expect(backoffSeconds(1, 60)).toBe(60);
  });

  it("doubles with each failure in a row, up to eight times the base", () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => backoffSeconds(n, 30))).toEqual([30, 60, 120, 240, 240, 240]);
  });

  it("never waits less than the service asked for, and never more than five minutes", () => {
    expect(backoffSeconds(1, 30, 90)).toBe(90);
    expect(backoffSeconds(4, 60)).toBe(MAX_BACKOFF_SECONDS);
    expect(backoffSeconds(1, 30, 10_000)).toBe(MAX_BACKOFF_SECONDS);
  });
});

describe("retryAfterSeconds", () => {
  const headers = (entries: Record<string, string>) => new Headers(entries);

  it("reads whole seconds from either rate-limit header", () => {
    expect(retryAfterSeconds(headers({ "ratelimit-reset": "42" }))).toBe(42);
    expect(retryAfterSeconds(headers({ "x-ratelimit-reset": "7" }))).toBe(7);
  });

  it("prefers the standard header and ignores anything that isn't whole seconds", () => {
    expect(retryAfterSeconds(headers({ "ratelimit-reset": "5", "x-ratelimit-reset": "9" }))).toBe(5);
    expect(retryAfterSeconds(headers({ "ratelimit-reset": "soon" }))).toBeUndefined();
    expect(retryAfterSeconds(headers({ "ratelimit-reset": "1.5" }))).toBeUndefined();
    expect(retryAfterSeconds(headers({}))).toBeUndefined();
  });
});

describe("errorCodeFor", () => {
  it("names what the streamer can fix, and calls the rest the service's", () => {
    expect(errorCodeFor(401)).toBe("bad_key");
    expect(errorCodeFor(403)).toBe("bad_key");
    expect(errorCodeFor(404)).toBe("not_found");
    expect(errorCodeFor(400)).toBe("bad_request");
    expect(errorCodeFor(429)).toBe("rate_limited");
    expect(errorCodeFor(500)).toBe("upstream");
    expect(errorCodeFor(503)).toBe("upstream");
  });
});
