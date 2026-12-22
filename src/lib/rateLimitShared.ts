import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || 'https://placeholder.convex.cloud');

// Cross-instance limit. If Convex is unreachable we allow the request: the per-instance limiter still ran first.
export async function checkSharedRateLimit(key: string, max: number, windowMs: number) {
  try {
    const r = await Promise.race([
      convex.mutation(api.rateLimit.consume, { serverSecret: process.env.SERVER_API_SECRET ?? '', key, max, windowMs }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), Number(process.env.RATE_LIMIT_SHARED_TIMEOUT_MS) || 2000)),
    ]);
    return r && r.allowed === false ? { allowed: false, retryAfterMs: r.retryAfterMs } : { allowed: true, retryAfterMs: 0 };
  } catch (e) {
    console.error('shared rate limit unavailable, allowing request:', e);
    return { allowed: true, retryAfterMs: 0 };
  }
}
