import { query, internalAction, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { api } from "./_generated/api";

// Internal mutation for syncing data (called by action)
export const updateGlobalStatsInternal = internalMutation({
  args: {
    source: v.string(),
    type: v.string(),
    data: v.any(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("externalInstitutionalData")
      .withIndex("by_source_and_type", (q) => q.eq("source", args.source).eq("type", args.type))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        data: args.data,
        lastUpdated: Date.now(),
      });
    } else {
      await ctx.db.insert("externalInstitutionalData", {
        source: args.source,
        type: args.type,
        data: args.data,
        lastUpdated: Date.now(),
      });
    }
  }
});

// Action to fetch external institutional data
// Internal: it had no caller and, being public, let anyone trigger outbound fetches and DB writes.
export const syncInstitutionalData = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      const covidRes = await fetch("https://disease.sh/v3/covid-19/all");
      if (!covidRes.ok) {
        throw new Error(`Failed to fetch COVID data: ${covidRes.status}`);
      }
      const covidData = await covidRes.json();

      await ctx.runMutation(internal.externalData.updateGlobalStatsInternal, {
        source: "disease.sh",
        type: "outbreak_global",
        data: {
          cases: covidData.cases,
          deaths: covidData.deaths,
          recovered: covidData.recovered,
          active: covidData.active,
          updated: covidData.updated,
        }
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }
});

export const getGlobalStats = query({
  args: {
    type: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("externalInstitutionalData")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .first();
  }
});
