import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.daily("purge expired rate limits", { hourUTC: 3, minuteUTC: 0 }, internal.rateLimit.purgeExpired, {});
crons.hourly("refresh landing page stats", { minuteUTC: 5 }, internal.stats.refreshSiteStats, {});
export default crons;
