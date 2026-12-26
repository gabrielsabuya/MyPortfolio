import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type BucketName = "auth" | "wishCreate" | "wishUpvote" | "upload";

interface LimitRule {
  max: number;
  windowMs: number;
  upstashWindow: `${number} m` | `${number} s`;
}

const RULES: Record<BucketName, LimitRule> = {
  auth: { max: 8, windowMs: 15 * 60 * 1000, upstashWindow: "15 m" },
  wishCreate: { max: 6, windowMs: 15 * 60 * 1000, upstashWindow: "15 m" },
  wishUpvote: { max: 45, windowMs: 15 * 60 * 1000, upstashWindow: "15 m" },
  upload: { max: 30, windowMs: 15 * 60 * 1000, upstashWindow: "15 m" },
};

const memoryBuckets = new Map<string, number[]>();
const upstashLimiters = new Map<BucketName, Ratelimit>();
let cachedRedis: Redis | null | undefined;

function getUpstashCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export function isUpstashConfigured(): boolean {
  return getUpstashCredentials() !== null;
}

function getRedis(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;
  const creds = getUpstashCredentials();
  if (!creds) {
    cachedRedis = null;
    return null;
  }
  cachedRedis = new Redis({ url: creds.url, token: creds.token });
  return cachedRedis;
}

function getUpstashLimiter(bucket: BucketName): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;

  const existing = upstashLimiters.get(bucket);
  if (existing) return existing;

  const rule = RULES[bucket];
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(rule.max, rule.upstashWindow),
    prefix: `portfolio:rl:${bucket}`,
  });
  upstashLimiters.set(bucket, limiter);
  return limiter;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkRateLimit(bucket: BucketName, key: string): Promise<RateLimitResult> {
  const rule = RULES[bucket];
  const upstash = getUpstashLimiter(bucket);

  if (upstash) {
    const result = await upstash.limit(key);
    const retryAfterSeconds = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
    return {
      allowed: result.success,
      remaining: result.remaining,
      retryAfterSeconds,
    };
  }

  // Bounded local-dev sliding-window fallback
  const now = Date.now();
  const compositeKey = `${bucket}:${key}`;
  const cutoff = now - rule.windowMs;

  if (memoryBuckets.size > 2000) {
    for (const [k, timestamps] of memoryBuckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        memoryBuckets.delete(k);
      } else {
        memoryBuckets.set(k, fresh);
      }
    }
  }

  const timestamps = (memoryBuckets.get(compositeKey) || []).filter((ts) => ts > cutoff);

  if (timestamps.length >= rule.max) {
    const oldest = timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000));
    memoryBuckets.set(compositeKey, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  timestamps.push(now);
  memoryBuckets.set(compositeKey, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, rule.max - timestamps.length),
    retryAfterSeconds: 0,
  };
}
