// The small rules both overlays share when they look up HenrikDev on a timer: how long to wait after a failure, how to read the
// "try again in N seconds" header, and which of our error codes a status stands for. They used to be written out in each hook
// (and once more in henrik-client.ts), which is how two copies drift apart.

import type { RankErrorCode } from "./rank-types";

/** The longest the overlays ever wait between lookups after failures. */
export const MAX_BACKOFF_SECONDS = 300;

/**
 * Seconds to wait before the next lookup after `errors` failures in a row: at least 30, at least the normal refresh and at least
 * what the service asked for, doubling with each failure (up to eight times the base) and never past MAX_BACKOFF_SECONDS.
 */
export function backoffSeconds(errors: number, refresh: number, retryAfter?: number): number {
  const base = Math.max(30, refresh, retryAfter ?? 0);
  return Math.min(MAX_BACKOFF_SECONDS, base * 2 ** Math.min(errors - 1, 3));
}

/** HenrikDev exposes its rate-limit headers to browsers: whole seconds until the window resets, or undefined. */
export function retryAfterSeconds(headers: Pick<Headers, "get">): number | undefined {
  const reset = headers.get("ratelimit-reset") ?? headers.get("x-ratelimit-reset");
  return reset && /^\d+$/.test(reset) ? Number(reset) : undefined;
}

/** The error a non-200 status stands for. Anything unlisted is the service's problem, not the streamer's. */
export function errorCodeFor(status: number): RankErrorCode {
  if (status === 401 || status === 403) return "bad_key";
  if (status === 404) return "not_found";
  if (status === 400) return "bad_request";
  if (status === 429) return "rate_limited";
  return "upstream";
}
