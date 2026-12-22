import { mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireServerSecret } from "./lib/serverAuth";

// Fixed-window counter shared by every server instance (the in-memory limiter is per instance).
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

// Deletes expired counters (run daily by convex/crons.ts) so the table does not grow forever.
export const purgeExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db.query("rateLimits").withIndex("by_resetAt", (q) => q.lt("resetAt", Date.now())).take(500);
    for (const row of expired) await ctx.db.delete(row._id);
    // A full batch means there may be more: continue right away.
    if (expired.length === 500) await ctx.scheduler.runAfter(0, internal.rateLimit.purgeExpired, {});
    return expired.length;
  },
});
