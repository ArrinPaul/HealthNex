import { query, internalQuery, internalMutation, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { queryWithAuth } from "./lib/withAuth";
import { ROLES, VERIFICATION_STATUS } from "./roles";

const COUNTED_TABLES = ["users", "communityReports", "healthData", "alerts", "diseaseOutbreaks"] as const;

// Public and reactive, so it must stay cheap: read ONE precomputed row instead of up to 5,000 documents
// (the old query re-ran for every visitor on each write to any of those tables, and capped counts at 1,000).
export const getLandingPageStats = query({
  handler: async (ctx) => {
    const row = await ctx.db.query("siteStats").first();
    if (row) {
      return {
        dataNodes: row.users + row.communityReports + row.healthData + row.diseaseOutbreaks,
        alertsSent: row.alerts,
        activeUsers: row.users,
        communityReports: row.communityReports,
      };
    }
    // Before the first hourly refresh: the old capped live count, so the page is never empty.
    const users = await ctx.db.query("users").take(1000);
    const reports = await ctx.db.query("communityReports").take(1000);
    const healthData = await ctx.db.query("healthData").take(1000);
    const alerts = await ctx.db.query("alerts").take(1000);
    const outbreaks = await ctx.db.query("diseaseOutbreaks").take(1000);
    return {
      dataNodes: users.length + reports.length + healthData.length + outbreaks.length,
      alertsSent: alerts.length,
      activeUsers: users.length,
      communityReports: reports.length,
    };
  },
});

export const countPage = internalQuery({
  args: { table: v.string(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { table, cursor }): Promise<{ count: number; cursor: string; done: boolean }> => {
    if (!(COUNTED_TABLES as readonly string[]).includes(table)) throw new Error("Table is not countable");
    const r = await (ctx.db as any).query(table).paginate({ numItems: 2000, cursor });
    return { count: r.page.length, cursor: r.continueCursor, done: r.isDone };
  },
});

export const saveSiteStats = internalMutation({
  args: { users: v.number(), communityReports: v.number(), healthData: v.number(), alerts: v.number(), diseaseOutbreaks: v.number() },
  handler: async (ctx, counts) => {
    const row = await ctx.db.query("siteStats").first();
    const doc = { ...counts, updatedAt: Date.now() };
    if (row) await ctx.db.patch(row._id, doc);
    else await ctx.db.insert("siteStats", doc);
  },
});

// Exact counts, 2,000 documents per read. Run hourly by convex/crons.ts; run once by hand after a deploy:
//   npx convex run stats:refreshSiteStats
export const refreshSiteStats = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const counts: Record<string, number> = {};
    for (const table of COUNTED_TABLES) {
      let n = 0;
      let cursor: string | null = null;
      do {
        const page: { count: number; cursor: string; done: boolean } = await ctx.runQuery(internal.stats.countPage, { table, cursor });
        n += page.count;
        cursor = page.done ? null : page.cursor;
      } while (cursor);
      counts[table] = n;
    }
    await ctx.runMutation(internal.stats.saveSiteStats, counts as any);
  },
});

export const getDashboardAggregates = queryWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;

    const user = await ctx.db.get(userId);
    // Public users get immediate access; only an outstanding health-worker
    // request holds an account back from viewing the dashboard.
    const awaitingHealthWorkerApproval =
      user?.role === ROLES.PUBLIC_USER &&
      user?.requestedRole === ROLES.HEALTH_WORKER &&
      user?.verificationStatus !== VERIFICATION_STATUS.VERIFIED &&
      user?.verificationStatus !== VERIFICATION_STATUS.REJECTED;
    if (!user || awaitingHealthWorkerApproval) {
      throw new Error("Unauthorized: Your account is pending admin approval");
    }

    const outbreaks = await ctx.db.query("diseaseOutbreaks").take(500);
    const reports = await ctx.db.query("communityReports").take(500);
    const healthData = await ctx.db.query("healthData").take(500);
    const waterQuality = await ctx.db.query("waterQuality").take(500);
    const alerts = await ctx.db.query("alerts").take(500);
    const users = await ctx.db.query("users").take(500);

    // 1. Distribution by category (Outbreaks + Reports)
    const distribution: Record<string, number> = {
      Waterborne: outbreaks.filter((o: any) => o.disease.toLowerCase().includes('water') || o.disease.toLowerCase().includes('cholera')).length + reports.filter((r: any) => r.category === 'water').length,
      Vector: outbreaks.filter((o: any) => o.disease.toLowerCase().includes('malaria') || o.disease.toLowerCase().includes('dengue')).length,
      Respiratory: outbreaks.filter((o: any) => o.disease.toLowerCase().includes('flu') || o.disease.toLowerCase().includes('covid')).length + reports.filter((r: any) => r.category === 'outbreak').length,
      Environmental: reports.filter((r: any) => r.category === 'environmental').length + waterQuality.filter((w: any) => w.quality === 'poor').length,
    };

    // 2. Trend Data (Last 6 months)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthLabel = months[d.getMonth()];
      const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime();

      const count = outbreaks.filter((o: any) => o.timestamp >= startOfMonth && o.timestamp <= endOfMonth).length +
                    reports.filter((r: any) => r.createdAt >= startOfMonth && r.createdAt <= endOfMonth).length;
      
      last6Months.push({
        month: monthLabel,
        actual: count,
      });
    }

    // 3. Stats for StatsGrid
    const totalCases = outbreaks.reduce((acc: number, o: any) => acc + (o.confirmedCases || 0), 0);
    const activeAlerts = alerts.filter((a: any) => a.isActive).length;
    const aiInsightsCount = outbreaks.filter((o: any) => o.severity === 'critical' || o.severity === 'high').length;

    return {
      distribution: Object.entries(distribution).map(([name, value]) => ({ name, value })),
      trends: last6Months,
      stats: {
        totalCases,
        activeAlerts,
        aiInsightsCount,
        totalNodes: users.length + reports.length + outbreaks.length
      }
    };
  }
});
