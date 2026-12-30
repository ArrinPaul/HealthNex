// Convex server functions for health data management
// Run: npx convex dev to generate the server code

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

import { mutationWithAuth, queryWithAuth } from "./lib/withAuth";
import { ROLES } from "./roles";
import { recordFailedStorageDeletion } from "./storageCleanup";
import { cleanHealthData, cleanNotes, commonHealthError } from "./lib/healthValidation";

// Add health data
export const addHealthData = mutationWithAuth({
  args: {
    type: v.union(v.literal("symptom"), v.literal("medication"), v.literal("vitals"), v.literal("water_test")),
    data: v.any(),
    location: v.optional(v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string())
    })),
    severity: v.optional(v.number()),
    notes: v.optional(v.string()),
    timestamp: v.optional(v.number()),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, type, data, location, severity, notes, timestamp } = args;
    // `data` is free-form JSON: cap it so one account cannot fill the database.
    if (JSON.stringify(data ?? null).length > 10_000 || (notes && notes.length > 2000)) {
      throw new Error("Health record is too large (data max 10KB, notes max 2000 characters)");
    }
    const bad = commonHealthError({ severity, notes, timestamp, location });
    if (bad) throw new Error(bad);
    const cleaned = cleanHealthData(type, data);
    if (cleaned.error) throw new Error(cleaned.error);
    return await ctx.db.insert("healthData", {
      userId,
      type,
      data: cleaned.data,
      location: location && { ...location, address: location.address?.trim() },
      severity,
      notes: cleanNotes(notes),
      timestamp: timestamp ?? Date.now(),
    });
  },
});

// Get health data for user
export const getUserHealthData = queryWithAuth({
  args: {
    type: v.optional(v.union(v.literal("symptom"), v.literal("medication"), v.literal("vitals"), v.literal("water_test"))),
  },
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    let query = ctx.db.query("healthData")
      .withIndex("by_user", (q: any) => q.eq("userId", userId));
    
    if (args.type) {
      query = query.filter((q: any) => q.eq(q.field("type"), args.type));
    }
    
    // shortcut: newest 500 records; add cursor pagination if users keep more than that.
    return await query.order("desc").take(500);
  },
});

export const getHealthDataById = queryWithAuth({
  args: { id: v.id("healthData") },
  handler: async (ctx: any, args: any) => {
    const { userId, id } = args;

    const record = await ctx.db.get(id);
    if (!record) {
      return null;
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser) {
      throw new Error("User not found");
    }

    // Admin reads any record; everyone else only their own (a health worker cannot read other people's).
    const isOwner = record.userId === userId;
    const allowed = currentUser.role === ROLES.ADMIN || isOwner;

    if (!allowed) {
      throw new Error("Unauthorized: You do not have permission to view this health record");
    }

    // Resolve file storage URL if an associated storage reference exists
    const storageId = (record as any).fileStorageId || record.data?.fileStorageId || record.data?.storageId;
    let fileUrl: string | null = null;
    if (storageId && typeof storageId === "string" && ctx.storage) {
      fileUrl = await ctx.storage.getUrl(storageId);
    }

    return {
      ...record,
      ...(fileUrl ? { fileUrl } : {}),
    };
  },
});

// Delete health data record with strict ownership or admin authorization and storage cleanup
export const deleteHealthData = mutationWithAuth({
  args: { id: v.id("healthData") },
  handler: async (ctx: any, args: any) => {
    const { userId, id } = args;

    const record = await ctx.db.get(id);
    if (!record) {
      throw new Error("Record not found");
    }

    const currentUser = await ctx.db.get(userId);
    const isOwner = record.userId === userId;
    const isAdmin = currentUser && (currentUser.role === ROLES.ADMIN);

    if (!isOwner && !isAdmin) {
      throw new Error("Unauthorized: You do not have permission to delete this health record");
    }

    let storageCleanupSuccess = true;
    let pendingRetryId: any = undefined;

    // Inspect if record or record.data references a Convex storage object
    const storageId = (record as any).fileStorageId || record.data?.fileStorageId || record.data?.storageId;
    if (storageId && typeof storageId === "string" && ctx.storage) {
      // Check if file is shared across multiple records before deleting from storage
      const otherRecords = await ctx.db
        .query("healthData")
        .filter((q: any) => q.and(
          q.neq(q.field("_id"), id),
          q.or(
            q.eq(q.field("fileStorageId"), storageId),
            q.eq(q.field("data.fileStorageId"), storageId),
            q.eq(q.field("data.storageId"), storageId)
          )
        ))
        .first();

      if (!otherRecords) {
        try {
          await ctx.storage.delete(storageId);
        } catch (storageErr: any) {
          console.warn(`Failed to delete associated storage file ${storageId}:`, storageErr);
          storageCleanupSuccess = false;
          pendingRetryId = await recordFailedStorageDeletion(ctx, {
            storageId,
            originTable: "healthData",
            originRecordId: id,
            requestedBy: userId,
            errorMessage: storageErr?.message,
          });
        }
      }
    }

    await ctx.db.delete(id);

    // AUDIT LOG
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: id,
      action: "HEALTH_RECORD_DELETE",
      details: `${currentUser?.name || "User"} (${currentUser?.role || "unknown"}) deleted health record of type ${record.type} (storageCleanup: ${storageCleanupSuccess})`,
      timestamp: Date.now(),
    });

    return { success: true, storageCleanupSuccess, pendingRetryId };
  },
});

// Get recent health data (for dashboard)
export const getRecentHealthData = queryWithAuth({
  args: {
    hours: v.optional(v.number()),
  },
  handler: async (ctx: any, args: any) => {
    // userId is injected by queryWithAuth
    const { userId } = args as any;
    const hoursAgo = Date.now() - (args.hours || 24) * 60 * 60 * 1000;
    
    return await ctx.db
      .query("healthData")
        .withIndex("by_user", (q: any) => q.eq("userId", userId))
        .filter((q: any) => q.gte(q.field("timestamp"), hoursAgo))
      .order("desc")
      .take(100);
  },
});

// Update an existing health data record
export const updateHealthData = mutationWithAuth({
  args: {
    id: v.id("healthData"),
    type: v.optional(v.union(v.literal("symptom"), v.literal("medication"), v.literal("vitals"), v.literal("water_test"))),
    data: v.any(),
    severity: v.optional(v.number()),
    notes: v.optional(v.string()),
    location: v.optional(v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string())
    })),
    timestamp: v.optional(v.number()),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, id, type, data, severity, notes, location, timestamp } = args;
    
    const record = await ctx.db.get(id);
    if (!record) {
      throw new Error("Record not found");
    }

    const currentUser = await ctx.db.get(userId);
    const isAdmin = currentUser && (currentUser.role === ROLES.ADMIN);
    
    if (record.userId !== userId && !isAdmin) {
      throw new Error("Unauthorized: You cannot edit another user's health records");
    }

    if (JSON.stringify(data ?? null).length > 10_000) {
      throw new Error("Health record is too large (data max 10KB, notes max 2000 characters)");
    }
    const bad = commonHealthError({ severity, notes, timestamp, location });
    if (bad) throw new Error(bad);
    const updates: any = {};
    if (type !== undefined) updates.type = type;
    if (data !== undefined) {
      const cleaned = cleanHealthData(type ?? record.type, data);
      if (cleaned.error) throw new Error(cleaned.error);
      updates.data = cleaned.data;
    }
    if (severity !== undefined) updates.severity = severity;
    if (notes !== undefined) updates.notes = cleanNotes(notes);
    if (location !== undefined) updates.location = { ...location, address: location.address?.trim() };
    // The record keeps its original date unless the caller sends a new one.
    if (timestamp !== undefined) updates.timestamp = timestamp;

    await ctx.db.patch(id, updates);

    // AUDIT LOG
    await ctx.db.insert("auditLogs", {
      userId,
      targetId: id,
      action: "HEALTH_RECORD_UPDATE",
      details: `${currentUser?.name || "User"} (${currentUser?.role || "unknown"}) updated health record of type ${record.type}`,
      timestamp: Date.now(),
    });

    return id;
  },
});

// Get all health data (for admins) or user's own health data (for standard users)
export const getAllHealthData = queryWithAuth({
  args: {
    type: v.optional(v.union(v.literal("symptom"), v.literal("medication"), v.literal("vitals"), v.literal("water_test"))),
  },
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const currentUser = await ctx.db.get(userId);
    if (!currentUser) {
      throw new Error("User not found");
    }

    const isAdmin = currentUser.role === ROLES.ADMIN;
    
    let query;
    if (isAdmin) {
      // Admins get all records
      query = ctx.db.query("healthData");
    } else {
      // Regular users get only their own
      query = ctx.db.query("healthData")
        .withIndex("by_user", (q: any) => q.eq("userId", userId));
    }

    if (args.type) {
      query = query.filter((q: any) => q.eq(q.field("type"), args.type));
    }

    // shortcut: newest 500 records; add cursor pagination for admins who need the full history.
    const records = await query.order("desc").take(500);
    
    // Resolve user details (each user once, not once per record)
    const users = new Map<string, any>();
    const recordsWithUser = [];
    for (const record of records) {
      if (!users.has(record.userId)) users.set(record.userId, await ctx.db.get(record.userId));
      const userDoc = users.get(record.userId);
      recordsWithUser.push({
        ...record,
        userName: userDoc ? userDoc.name : "Unknown User",
        userEmail: userDoc ? userDoc.email : "",
      });
    }
    
    return recordsWithUser;
  },
});


