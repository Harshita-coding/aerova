// Sliding-window rate limiter.
//
// State lives in process memory, so on serverless platforms (Vercel) each warm instance keeps
// its own counters. That makes this a best-effort abuse brake, not a global guarantee; for hard
// limits put a shared store (e.g. Upstash/Redis) or the platform firewall in front.

export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_TRACKED_KEYS = 5000;
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  rule: RateLimitRule,
  now: number = Date.now()
): RateLimitResult {
  const windowStart = now - rule.windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > windowStart);

  if (hits.length >= rule.limit) {
    buckets.set(key, hits);
    const retryMs = hits[0] + rule.windowMs - now;
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)) };
  }

  hits.push(now);
  buckets.set(key, hits);

  if (buckets.size > MAX_TRACKED_KEYS) {
    // Bound memory: drop keys whose hits have all expired, then the oldest keys if still too big.
    for (const [k, v] of Array.from(buckets.entries())) {
      if (v.every((t) => t <= windowStart)) buckets.delete(k);
    }
    for (const k of Array.from(buckets.keys())) {
      if (buckets.size <= MAX_TRACKED_KEYS) break;
      buckets.delete(k);
    }
  }

  return { allowed: true, remaining: rule.limit - hits.length, retryAfterSeconds: 0 };
}

export function resetRateLimits(): void {
  buckets.clear();
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (headers.get('x-real-ip') ?? 'unknown').slice(0, 64);
}
