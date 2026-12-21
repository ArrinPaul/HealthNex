import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireServerSecret } from "./lib/serverAuth";

// Fixed-window counter shared by every server instance (the in-memory limiter is per instance).
// shortcut: one row per key, never purged; add a daily cron that deletes rows past resetAt if keys pile up.
export const consume = mutation({
  args: { serverSecret: v.string(), key: v.string(), max: v.number(), windowMs: v.number() },
  handler: async (ctx, { serverSecret, key, max, windowMs }) => {
    requireServerSecret(serverSecret);
    const now = Date.now();
    const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (!row || now > row.resetAt) {
      if (row) await ctx.db.patch(row._id, { count: 1, resetAt: now + windowMs });
      else await ctx.db.insert("rateLimits", { key, count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterMs: 0 };
    }
    if (row.count >= max) return { allowed: false, retryAfterMs: row.resetAt - now };
    await ctx.db.patch(row._id, { count: row.count + 1 });
    return { allowed: true, retryAfterMs: 0 };
  },
});
