// Convex schema definition
// Run: npx convex dev to generate the server code

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    passwordChangedAt: v.optional(v.number()), // sessions issued before this are revoked
    role: v.optional(v.string()),
    requestedRole: v.optional(v.string()),
    verificationDocUrl: v.optional(v.string()), // URL for license/ID
    verificationDocStorageId: v.optional(v.id("_storage")), // Dedicated Convex storage reference
    verificationDocName: v.optional(v.string()), // Sanitized document filename
    verificationStatus: v.optional(v.union(v.literal("none"), v.literal("pending"), v.literal("verified"), v.literal("rejected"))),
    verificationNote: v.optional(v.string()), // admin's short reason when a request is rejected
    createdAt: v.number(),
    lastLoginAt: v.optional(v.number()),
    isActive: v.boolean(),
    // Onboarding fields
    onboardingCompleted: v.optional(v.boolean()),
    dateOfBirth: v.optional(v.string()),
    gender: v.optional(v.string()),
    location: v.optional(v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string()),
      state: v.optional(v.string()),
      district: v.optional(v.string()),
    })),
    bloodGroup: v.optional(v.string()),
    medicalConditions: v.optional(v.array(v.string())),
    occupation: v.optional(v.string()),
    phone: v.optional(v.string()),
  }).index("by_email", ["email"])
    .index("by_verification_status", ["verificationStatus"]),

  auditLogs: defineTable({
    userId: v.id("users"), // Admin who performed the action
    targetId: v.optional(v.string()), // ID of user/report/etc being modified
    action: v.string(), // "ROLE_CHANGE", "REPORT_RESOLVED", "PASSWORD_RESET", "ALERT_BROADCAST"
    details: v.string(),
    timestamp: v.number(),
  }).index("by_timestamp", ["timestamp"])
    .index("by_user", ["userId"]),

  healthData: defineTable({
    userId: v.id("users"),
    type: v.union(v.literal("symptom"), v.literal("medication"), v.literal("vitals"), v.literal("water_test")),
    data: v.any(),
    timestamp: v.number(),
    location: v.optional(v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string())
    })),
    severity: v.optional(v.number()), // 1-10 scale
    notes: v.optional(v.string()),
  }).index("by_user", ["userId"])
    .index("by_user_and_type", ["userId", "type"])
    .index("by_timestamp", ["timestamp"]),

  communityReports: defineTable({
    userId: v.id("users"),
    title: v.string(),
    description: v.string(),
    category: v.union(v.literal("water"), v.literal("health"), v.literal("outbreak"), v.literal("environmental"), v.literal("safety")),
    location: v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string())
    }),
    severity: v.union(v.literal(1), v.literal(2), v.literal(3), v.literal(4), v.literal(5)),
    status: v.union(v.literal("open"), v.literal("investigating"), v.literal("resolved")),
    upvotes: v.number(),
    downvotes: v.number(),
    attachmentStorageId: v.optional(v.id("_storage")),
    attachmentName: v.optional(v.string()),
    attachmentMimeType: v.optional(v.string()),
    attachmentSize: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_location", ["location.latitude", "location.longitude"])
    .index("by_category", ["category"])
    .index("by_status", ["status"])
    .index("by_category_and_status", ["category", "status"])
    .index("by_created", ["createdAt"]),

  diseaseOutbreaks: defineTable({
    disease: v.string(),
    cases: v.number(),
    location: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    symptoms: v.optional(v.array(v.string())),
    reportedBy: v.string(), // userId
    notes: v.optional(v.string()),
    timestamp: v.number(),
    status: v.union(v.literal("pending"), v.literal("active"), v.literal("contained"), v.literal("resolved")),
    confirmedCases: v.number(),
    suspectedCases: v.number(),
    deaths: v.number(),
    recovered: v.number(),
  }).index("by_location", ["location"])
    .index("by_status", ["status"])
    .index("by_severity", ["severity"])
    .index("by_timestamp", ["timestamp"])
    .index("by_status_and_timestamp", ["status", "timestamp"])
    .index("by_reportedBy", ["reportedBy"]),

  waterQuality: defineTable({
    location: v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string())
    }),
    pH: v.optional(v.number()),
    turbidity: v.optional(v.number()),
    chlorine: v.optional(v.number()),
    bacteria: v.optional(v.number()),
    temperature: v.optional(v.number()),
    testDate: v.number(),
    testedBy: v.optional(v.id("users")),
    source: v.union(v.literal("user_report"), v.literal("official_test"), v.literal("sensor")),
    quality: v.union(v.literal("excellent"), v.literal("good"), v.literal("fair"), v.literal("poor")),
  }).index("by_location", ["location.latitude", "location.longitude"])
    .index("by_test_date", ["testDate"])
    .index("by_quality", ["quality"]),

  alerts: defineTable({
    type: v.union(v.literal("health_alert"), v.literal("weather_warning"), v.literal("water_quality"), v.literal("outbreak")),
    title: v.string(),
    message: v.string(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    location: v.optional(v.object({
      latitude: v.number(),
      longitude: v.number(),
      radius: v.number(), // in kilometers
    })),
    createdAt: v.number(),
    expiresAt: v.optional(v.number()),
    isActive: v.boolean(),
    source: v.union(v.literal("system"), v.literal("admin"), v.literal("ai_prediction")),
    createdBy: v.optional(v.id("users")),
  }).index("by_type", ["type"])
    .index("by_severity", ["severity"])
    .index("by_active", ["isActive"])
    .index("by_created", ["createdAt"]),

  chatMessages: defineTable({
    userId: v.optional(v.id("users")),
    sessionId: v.string(),
    message: v.string(),
    response: v.optional(v.string()),
    timestamp: v.number(),
        context: v.optional(v.any()),
      }).index("by_session", ["sessionId"])
        .index("by_user", ["userId"])
        .index("by_timestamp", ["timestamp"]),
    
      usageTracking: defineTable({
        userId: v.optional(v.id("users")),
        feature: v.string(), // "chatbot", "ocr", "prediction", "symptom_analysis"
        timestamp: v.number(),
        status: v.string(), // "success", "error"
        tokens: v.optional(v.number()),
      }).index("by_feature", ["feature"])
        .index("by_timestamp", ["timestamp"])
        .index("by_user", ["userId"]),

      supportTickets: defineTable({
        name: v.string(),
        email: v.string(),
        subject: v.string(),
        message: v.string(),
        userId: v.optional(v.id("users")),
        status: v.union(v.literal("open"), v.literal("in-progress"), v.literal("closed")),
        priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
        createdAt: v.number(),
      }).index("by_status", ["status"])
        .index("by_created", ["createdAt"]),

  externalInstitutionalData: defineTable({
    source: v.string(), // e.g., "disease.sh", "WHO"
    type: v.string(), // e.g., "outbreak_global", "indicator_life_expectancy"
    data: v.any(),
    lastUpdated: v.number(),
  }).index("by_source_and_type", ["source", "type"])
    .index("by_type", ["type"]),

  healthAssessments: defineTable({
    userId: v.id("users"),
    predictedDisease: v.string(),
    predictionScore: v.number(), // percentage
    symptomsProvided: v.array(v.string()),
    timestamp: v.number(),
    notes: v.optional(v.string()),
  }).index("by_user", ["userId"]).index("by_timestamp", ["timestamp"]),

  // SEC-STOR-02: Durable queue for storage deletion retry tracking
  pendingStorageDeletions: defineTable({
    storageId: v.id("_storage"),
    originTable: v.string(), // "healthData" | "communityReports" | "users"
    originRecordId: v.optional(v.string()), // ID of the deleted/updated record
    requestedBy: v.optional(v.id("users")), // User ID who initiated the operation
    attempts: v.number(), // Number of attempted deletions
    lastAttemptAt: v.number(),
    lastError: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("exhausted"),
      v.literal("superseded_or_referenced")
    ),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_storageId", ["storageId"]),

  // One row of exact totals for the public landing page, refreshed hourly (see convex/stats.ts).
  siteStats: defineTable({
    users: v.number(),
    communityReports: v.number(),
    healthData: v.number(),
    alerts: v.number(),
    diseaseOutbreaks: v.number(),
    updatedAt: v.number(),
  }),

  // Shared rate-limit counters (see convex/rateLimit.ts).
  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    resetAt: v.number(),
  }).index("by_key", ["key"]).index("by_resetAt", ["resetAt"]),
});
