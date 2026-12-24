import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { mutationWithAuth, queryWithAuth } from "./lib/withAuth";
import { ROLES } from "./roles";

const clean = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, " ").trim();

// Same rules for create and edit. Returns a friendly error or null.
function checkAlert(title: string, message: string, radius: number | undefined): string | null {
  if (title.length < 3 || title.length > 100) return "Title must be 3 to 100 characters";
  if (message.length < 3 || message.length > 1000) return "Message must be 3 to 1000 characters";
  if (radius !== undefined && !(Number.isInteger(radius) && radius >= 1 && radius <= 100)) {
    return "Radius must be a whole number from 1 to 100";
  }
  return null;
}

export const broadcastAlert = mutationWithAuth({
  args: {
    title: v.string(),
    message: v.string(),
    type: v.union(v.literal("health_alert"), v.literal("weather_warning"), v.literal("water_quality"), v.literal("outbreak")),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    radius: v.optional(v.number()),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, radius, ...alertData } = args as any;
    
    // Check if user is health-worker or above
    const user = await ctx.db.get(userId);
    if (!user || (user.role !== ROLES.HEALTH_WORKER && user.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized to broadcast alerts");
    }

    alertData.title = clean(alertData.title);
    alertData.message = clean(alertData.message);
    const bad = checkAlert(alertData.title, alertData.message, radius);
    if (bad) throw new Error(bad);

    const alertId = await ctx.db.insert("alerts", {
      ...alertData,
      createdBy: userId,
      isActive: true,
      createdAt: Date.now(),
      source: user.role === ROLES.HEALTH_WORKER ? "system" : "admin",
      location: radius ? {
        latitude: 20.5937, // Default baseline center coordinates of India
        longitude: 78.9629,
        radius: radius
      } : undefined
    });

    // AUDIT LOG
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: alertId,
      action: "ALERT_BROADCAST",
      details: `${user.name} broadcasted a ${args.severity} severity alert: ${args.title}`,
      timestamp: Date.now(),
    });

    return alertId;
  },
});

export const getActiveAlerts = query({
  handler: async (ctx) => {
    return await ctx.db
      .query("alerts")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .order("desc")
      .collect();
  },
});

export const deactivateAlert = mutationWithAuth({
  args: {
    alertId: v.id("alerts"),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, alertId } = args;
    
    const user = await ctx.db.get(userId);
    if (!user || (user.role !== ROLES.HEALTH_WORKER && user.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized to resolve alerts");
    }

    const existing = await ctx.db.get(alertId);
    if (!existing) throw new Error("Alert not found");
    if (!existing.isActive) return { success: true }; // already resolved: no-op, no audit entry

    await ctx.db.patch(alertId, { isActive: false });

    // AUDIT LOG
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: alertId,
      action: "ALERT_DEACTIVATE",
      details: `${user.name} marked the alert "${String(existing.title ?? 'untitled').slice(0, 80)}" as resolved`,
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

export const reactivateAlert = mutationWithAuth({
  args: {
    alertId: v.id("alerts"),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, alertId } = args;

    const user = await ctx.db.get(userId);
    if (!user || (user.role !== ROLES.HEALTH_WORKER && user.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized to reactivate alerts");
    }

    const existing = await ctx.db.get(alertId);
    if (!existing) throw new Error("Alert not found");
    if (existing.isActive) return { success: true };

    await ctx.db.patch(alertId, { isActive: true });
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: alertId,
      action: "ALERT_REACTIVATE",
      details: `${user.name} reactivated alert ${alertId}`,
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

// Update an existing alert
export const updateAlert = mutationWithAuth({
  args: {
    alertId: v.id("alerts"),
    title: v.string(),
    message: v.string(),
    type: v.union(v.literal("health_alert"), v.literal("weather_warning"), v.literal("water_quality"), v.literal("outbreak")),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    radius: v.optional(v.number()),
  },
  handler: async (ctx: any, args: any) => {
    let { userId, alertId, title, message, type, severity, radius } = args;
    
    const user = await ctx.db.get(userId);
    if (!user || (user.role !== ROLES.HEALTH_WORKER && user.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized to edit alerts");
    }

    const existingAlert = await ctx.db.get(alertId);
    if (!existingAlert) {
      throw new Error("Alert not found");
    }

    // Only the alert's creator or an admin may edit it.
    if (user.role !== ROLES.ADMIN && existingAlert.createdBy !== userId) {
      throw new Error("Unauthorized: only the person who sent this alert or an admin can edit it");
    }
    title = clean(title);
    message = clean(message);
    const bad = checkAlert(title, message, radius);
    if (bad) throw new Error(bad);

    await ctx.db.patch(alertId, {
      title,
      message,
      type,
      severity,
      location: radius ? {
        latitude: 20.5937,
        longitude: 78.9629,
        radius: radius
      } : undefined
    });

    // AUDIT LOG
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: alertId,
      action: "ALERT_UPDATE",
      details: `${user.name} updated alert: ${title} (${severity})`,
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

export const getAllAlerts = query({
  handler: async (ctx) => {
    return await ctx.db
      .query("alerts")
      .order("desc")
      .collect();
  },
});

