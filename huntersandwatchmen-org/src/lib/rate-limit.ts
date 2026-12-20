// Best-effort rate caps for the public fetching doors (verify + submit).
//
// Serverless instances each keep their own counters, so a cap here is a
// speed bump spread across instances, not a vault door — it keeps a free
// door from being worked like a scraper; it does not pretend to be a
// hard security boundary. The SSRF guards in watchman-read.ts are the
// hard boundary; this is the courtesy limit in front of them.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; remaining: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (b.count >= limit) return { ok: false, remaining: 0 };
  b.count += 1;
  return { ok: true, remaining: limit - b.count };
}

export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  const first = fwd ? fwd.split(",")[0].trim() : "";
  return first || "unknown";
}

export const VERIFY_CAP = { bucket: "verify", limit: 30, windowMs: 3_600_000 };
export const SUBMIT_CAP = { bucket: "submit", limit: 10, windowMs: 3_600_000 };
