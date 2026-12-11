import type { NextRequest } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

interface RateLimitEntry {
  timestamps: number[];
}

declare global {
  var __applyRateLimitStore: Map<string, RateLimitEntry> | undefined;
}

const store: Map<string, RateLimitEntry> =
  globalThis.__applyRateLimitStore ?? new Map<string, RateLimitEntry>();

globalThis.__applyRateLimitStore = store;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Extracts the client IP from standard proxy and Vercel headers.
 */
export function getClientIp(request: NextRequest): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Standard HTTP headers describing rate-limit quota and retry timing.
 */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
  };
  if (!result.allowed && result.retryAfterSeconds > 0) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}

/**
 * Fast per-instance in-memory sliding window IP limiter.
 */
export function checkIpRateLimit(
  key: string,
  maxRequests = 5,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const entry = store.get(key) ?? { timestamps: [] };

  const recent = entry.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  if (store.size > 1000) {
    for (const [k, value] of store.entries()) {
      if (value.timestamps.every((ts) => ts <= windowStart)) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Two-tier rate limiter: blocks burst abuse in memory first, then enforces a
 * distributed fixed-window counter in Supabase Postgres when configured.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const memoryResult = checkIpRateLimit(key, maxRequests, windowMs);
  if (!memoryResult.allowed || !isSupabaseConfigured()) {
    return memoryResult;
  }

  const now = Date.now();
  const bucketStart = Math.floor(now / windowMs) * windowMs;
  const bucketEnd = bucketStart + windowMs;
  const bucketKey = `${key}:${bucketStart}`;
  const retryAfterSeconds = Math.max(1, Math.ceil((bucketEnd - now) / 1000));

  try {
    const supabase = getSupabaseAdmin();
    const { data: countData, error: rpcError } = await supabase.rpc(
      "consume_rate_limit",
      {
        p_key: bucketKey,
        p_expires_at: new Date(bucketEnd + 5_000).toISOString(),
      }
    );

    if (rpcError) {
      console.warn("[rate-limit] Supabase RPC fallback to memory:", rpcError.message);
      return memoryResult;
    }

    const currentCount = typeof countData === "number" ? countData : 1;
    if (currentCount > maxRequests) {
      return {
        allowed: false,
        limit: maxRequests,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - currentCount),
      retryAfterSeconds: 0,
    };
  } catch (err) {
    console.warn("[rate-limit] Supabase fallback to memory limiter:", err);
    return memoryResult;
  }
}
