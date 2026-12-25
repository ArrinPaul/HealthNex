import { mutation, query, internalMutation, internalQuery, action } from "./_generated/server";
import { v } from "convex/values";
import { onboardingError, phoneError, stripControl } from "./lib/onboardingValidation";
import { mutationWithAuth, queryWithAuth } from "./lib/withAuth";
import { ROLES, ROLE_HIERARCHY, VERIFICATION_STATUS, UserRole } from "./roles";
import { internal } from "./_generated/api";
import { recordFailedStorageDeletion } from "./storageCleanup";
import bcrypt from "bcryptjs";
import { requireServerSecret } from "./lib/serverAuth";
import { verifyJWT, isSessionRevoked } from "./lib/jwt";
import { Id } from "./_generated/dataModel";

const VALID_ROLES = Object.values(ROLES);

// Create a new user
export const createUser = mutation({
  args: {
    serverSecret: v.string(),
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    role: v.optional(v.string()),
    verificationDocUrl: v.optional(v.string()),
  },
  handler: async (ctx, rawArgs) => {
    requireServerSecret(rawArgs.serverSecret);
    // shortcut: rows created before this change keep their original email case; backfill with a migration if any exist.
    const args = { ...rawArgs, email: rawArgs.email.trim().toLowerCase() };
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    
    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    const requestedRole = (args.role && VALID_ROLES.includes(args.role as UserRole))
      ? args.role as UserRole
      : ROLES.PUBLIC_USER;

    // Public users get immediate access, so the account's actual role starts
    // (and stays) at public-user. A health-worker request only takes effect
    // once an admin verifies it (see verifyUser) — it must never be granted
    // up front, so it's tracked separately in verificationStatus/pending queue.
    const initialVerificationStatus = requestedRole === ROLES.HEALTH_WORKER
      ? VERIFICATION_STATUS.PENDING
      : VERIFICATION_STATUS.NONE;

    const userId = await ctx.db.insert("users", {
      email: args.email,
      name: args.name,
      passwordHash: args.passwordHash,
      role: ROLES.PUBLIC_USER,
      requestedRole: requestedRole,
      verificationDocUrl: args.verificationDocUrl,
      verificationStatus: initialVerificationStatus,
      createdAt: Date.now(),
      isActive: true,
      onboardingCompleted: false,
    });

    return userId;
  },
});

// Trusted seeding path for dev/test accounts (scripts/seed-accounts.ts,
// scripts/seed-admin.ts). Unlike createUser, this sets the role directly and
// marks the account pre-approved. internalMutation so it is only reachable
// via `npx convex run` (deploy-key CLI auth) or another Convex function —
// never from a public client, since that would let anyone self-grant admin.
export const seedUserWithRole = internalMutation({
  args: {
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    if (!VALID_ROLES.includes(args.role as UserRole)) {
      throw new Error(`Invalid role: ${args.role}. Valid roles: ${VALID_ROLES.join(', ')}`);
    }

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    const userId = await ctx.db.insert("users", {
      email: args.email,
      name: args.name,
      passwordHash: args.passwordHash,
      role: args.role,
      requestedRole: args.role,
      verificationStatus: VERIFICATION_STATUS.VERIFIED,
      createdAt: Date.now(),
      isActive: true,
      onboardingCompleted: true,
    });

    return userId;
  },
});

export const getAllUsers = queryWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const currentUser = await ctx.db.get(userId);
    
    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can view all users");
    }

    const users = await ctx.db.query("users").collect();
    return users.map((u: any) => {
      const { passwordHash: _hash, ...safeUser } = u;
      return safeUser;
    });
  },
});

export const getPendingVerifications = queryWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const currentUser = await ctx.db.get(userId);
    
    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can view pending verifications");
    }

    const pending = await ctx.db
      .query("users")
      .withIndex("by_verification_status", (q: any) => q.eq("verificationStatus", VERIFICATION_STATUS.PENDING))
      .collect();

    return pending.map((u: any) => {
      const { passwordHash: _hash, ...safeUser } = u;
      return safeUser;
    });
  },
});

// Generate an authenticated Convex upload URL for health worker credentials
export const generateCredentialUploadUrl = mutationWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const currentUser = await ctx.db.get(userId);
    if (!currentUser) throw new Error("User not found");

    // Only allow users who are applying for health worker or are health worker / admin
    const canUpload = currentUser.requestedRole === ROLES.HEALTH_WORKER ||
                      currentUser.role === ROLES.HEALTH_WORKER ||
                      currentUser.role === ROLES.ADMIN;

    if (!canUpload) {
      throw new Error("Unauthorized: Only healthcare worker applicants or personnel can upload credentials");
    }

    return await ctx.storage.generateUploadUrl();
  },
});

// Securely attach an uploaded credential document to the authenticated caller's account
export const attachVerificationDocument = mutationWithAuth({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, storageId, fileName } = args;
    const currentUser = await ctx.db.get(userId);
    if (!currentUser) throw new Error("User not found");

    // Clean up superseded previous credential storage object if one existed
    const previousStorageId = currentUser.verificationDocStorageId;
    if (previousStorageId && previousStorageId !== storageId && ctx.storage) {
      try {
        await ctx.storage.delete(previousStorageId);
      } catch (err: any) {
        console.warn(`Failed to delete superseded credential storage object ${previousStorageId}:`, err);
        await recordFailedStorageDeletion(ctx, {
          storageId: previousStorageId,
          originTable: "users",
          originRecordId: userId,
          requestedBy: userId,
          errorMessage: err?.message,
        });
      }
    }

    // Sanitize filename — strip path traversal characters and limit length
    const sanitizedFileName = fileName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120) || "credential_document";

    await ctx.db.patch(userId, {
      verificationDocStorageId: storageId,
      verificationDocName: sanitizedFileName,
      verificationDocUrl: sanitizedFileName, // Preserved for legacy display compatibility
      requestedRole: ROLES.HEALTH_WORKER,
      verificationStatus: VERIFICATION_STATUS.PENDING,
    });

    // AUDIT LOG
    await logAction(
      ctx,
      userId,
      "CREDENTIAL_DOCUMENT_ATTACHED",
      userId,
      `${currentUser.name} uploaded verification credential: ${sanitizedFileName}`
    );

    return { success: true };
  },
});

// Admin-only query to resolve signed, short-lived download URL for verification documents
export const getVerificationDocumentUrl = queryWithAuth({
  args: { targetUserId: v.id("users") },
  handler: async (ctx: any, args: any) => {
    const { userId, targetUserId } = args;

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || currentUser.role !== ROLES.ADMIN) {
      throw new Error("Unauthorized: Only administrators can view verification documents");
    }

    const targetUser = await ctx.db.get(targetUserId);
    if (!targetUser) {
      throw new Error("Target user not found");
    }

    const storageId = targetUser.verificationDocStorageId;
    if (!storageId) {
      const fileName = targetUser.verificationDocName || targetUser.verificationDocUrl || null;
      // Only an account that recorded a filename before cloud storage is "legacy"; otherwise nothing was uploaded.
      return { url: null, fileName, isLegacy: !!fileName };
    }

    let downloadUrl: string | null = null;
    if (ctx.storage) {
      try {
        downloadUrl = await ctx.storage.getUrl(storageId);
      } catch (storageErr) {
        console.warn(`Failed to generate storage URL for ${storageId}:`, storageErr);
      }
    }

    return {
      url: downloadUrl,
      fileName: targetUser.verificationDocName || "credential_document",
      isLegacy: false
    };
  },
});

// Internal helper for audit logging
async function logAction(ctx: any, userId: any, action: string, targetId: string, details: string) {
  await ctx.db.insert("auditLogs", {
    userId,
    targetId,
    action,
    details,
    timestamp: Date.now(),
  });
}

export const verifyUser = mutationWithAuth({
  args: {
    targetUserId: v.id("users"),
    status: v.union(v.literal(VERIFICATION_STATUS.VERIFIED), v.literal(VERIFICATION_STATUS.REJECTED)),
    adminNotes: v.optional(v.string()),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, targetUserId, status, adminNotes } = args;
    
    const currentUser = await ctx.db.get(userId);
    const targetUser = await ctx.db.get(targetUserId);

    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can verify users");
    }

    if (!targetUser) throw new Error("Target user not found");

    // Decide from the current state: approve only a pending request; reject a pending one or revoke an approved one.
    const current = targetUser.verificationStatus;
    if (status === VERIFICATION_STATUS.VERIFIED && current !== VERIFICATION_STATUS.PENDING) {
      throw new Error("This user has no pending request to approve");
    }
    if (status === VERIFICATION_STATUS.REJECTED && current !== VERIFICATION_STATUS.PENDING && current !== VERIFICATION_STATUS.VERIFIED) {
      throw new Error("This user has no pending request to reject");
    }
    if (targetUser.role === ROLES.ADMIN) {
      throw new Error("An admin's access cannot be changed here");
    }

    const patch: any = {
      verificationStatus: status,
    };

    const note = typeof adminNotes === "string" ? adminNotes.trim().slice(0, 200) : "";
    if (status === VERIFICATION_STATUS.VERIFIED) {
      patch.role = targetUser.requestedRole || ROLES.PUBLIC_USER;
      patch.verificationNote = undefined;
    } else {
      patch.role = ROLES.PUBLIC_USER;
      patch.verificationNote = note || undefined; // shown to the user on /pending-approval
    }

    await ctx.db.patch(targetUserId, patch);

    // AUDIT LOG
    await logAction(
      ctx, 
      userId, 
      "USER_VERIFICATION", 
      targetUserId, 
      `${currentUser.name} ${status} ${targetUser.name}'s request for ${targetUser.requestedRole} role. Notes: ${note || "None"}`
    );

    return { success: true };
  },
});

// One-time migration: set onboardingCompleted for existing users
// One-off migration utility (scripts/migrate-accounts.ts). internalMutation
// so it's only reachable via `npx convex run`, never from a public client.
export const migrateOnboarding = internalMutation({
  args: {
    email: v.string(),
    onboardingCompleted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (!user) throw new Error(`User not found: ${args.email}`);

    await ctx.db.patch(user._id, {
      onboardingCompleted: args.onboardingCompleted,
    });

    return { success: true, userId: user._id };
  },
});

export const updateUserRole = mutationWithAuth({
  args: {
    targetUserId: v.id("users"),
    newRole: v.string(),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, targetUserId, newRole } = args;
    
    if (!VALID_ROLES.includes(newRole as UserRole)) {
      throw new Error(`Invalid role: ${newRole}. Valid roles: ${VALID_ROLES.join(', ')}`);
    }

    const currentUser = await ctx.db.get(userId);
    const targetUser = await ctx.db.get(targetUserId);

    if (!currentUser || !targetUser) throw new Error("User not found");

    if (userId === targetUserId) {
      throw new Error("You cannot change your own role");
    }
    if (targetUser.role === ROLES.ADMIN && newRole !== ROLES.ADMIN) {
      const admins = await ctx.db.query("users")
        .filter((q: any) => q.and(q.eq(q.field("role"), ROLES.ADMIN), q.neq(q.field("isActive"), false)))
        .take(2);
      if (admins.length <= 1) throw new Error("The last remaining admin cannot be demoted");
    }

    // Role Hierarchy check — Admin is the top tier and can modify anyone, including other admins.
    const currentUserLevel = ROLE_HIERARCHY[currentUser.role as UserRole] || 0;
    const targetUserLevel = ROLE_HIERARCHY[targetUser.role as UserRole] || 0;
    const newRoleLevel = ROLE_HIERARCHY[newRole as UserRole] || 0;

    if (currentUserLevel <= targetUserLevel && currentUser.role !== ROLES.ADMIN) {
      throw new Error("You can only modify users with a lower role than yours");
    }

    if (newRoleLevel >= currentUserLevel && currentUser.role !== ROLES.ADMIN) {
      throw new Error("You cannot promote someone to your level or higher");
    }

    await ctx.db.patch(targetUserId, {
      role: newRole,
      requestedRole: newRole,
    });

    // AUDIT LOG
    await logAction(ctx, userId, "ROLE_CHANGE", targetUserId, `${currentUser.name} changed ${targetUser.name}'s role to ${newRole}`);
  },
});

export const setUserActive = mutationWithAuth({
  args: { targetUserId: v.id("users"), active: v.boolean() },
  handler: async (ctx: any, args: any) => {
    const { userId, targetUserId, active } = args;
    const currentUser = await ctx.db.get(userId);
    if (!currentUser || currentUser.role !== ROLES.ADMIN) {
      throw new Error("Unauthorized: Only admins can disable or enable accounts");
    }
    const target = await ctx.db.get(targetUserId);
    if (!target) throw new Error("User not found");
    if (!active) {
      if (userId === targetUserId) throw new Error("You cannot disable your own account");
      if (target.role === ROLES.ADMIN && target.isActive !== false) {
        const admins = await ctx.db.query("users")
          .filter((q: any) => q.and(q.eq(q.field("role"), ROLES.ADMIN), q.neq(q.field("isActive"), false)))
          .take(2);
        if (admins.length <= 1) throw new Error("The last active admin cannot be disabled");
      }
    }
    await ctx.db.patch(targetUserId, { isActive: active });
    await logAction(ctx, userId, active ? "USER_ENABLED" : "USER_DISABLED", targetUserId, `${currentUser.name} ${active ? "enabled" : "disabled"} ${target.name}'s account`);
    return { success: true };
  },
});

export const getAuditLogs = queryWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const currentUser = await ctx.db.get(userId);
    
    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can view audit logs");
    }

    const logs = await ctx.db.query("auditLogs").order("desc").take(100);
    const names = new Map<string, string>();
    for (const id of new Set(logs.map((l: any) => l.userId))) {
      const u = await ctx.db.get(id as any);
      names.set(id as string, (u as any)?.name ?? "Unknown admin");
    }
    // Old entries may hold very long text: cap what we send so the page stays usable.
    return logs.map((l: any) => ({ ...l, details: String(l.details ?? '').slice(0, 500), adminName: names.get(l.userId) }));
  }
});

// Look up a user by email including the password hash. internalQuery so the
// hash is never reachable by any external client — only verifyCredentials
// below (and other Convex functions) can call this.
export const getUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (!user) return null;

    return {
      _id: user._id,
      email: user.email,
      name: user.name,
      passwordHash: user.passwordHash,
      role: user.role,
      requestedRole: user.requestedRole,
      isActive: user.isActive,
      verificationStatus: user.verificationStatus,
      onboardingCompleted: user.onboardingCompleted,
    };
  },
});

// Public login entry point. Verifies the password inside Convex so the
// password hash never leaves the deployment — returns the safe user object
// on success, or null on any failure (unknown email or wrong password).
export const verifyCredentials = action({
  args: { serverSecret: v.string(), email: v.string(), password: v.string() },
  handler: async (ctx, args): Promise<{
    _id: string;
    email: string;
    name: string;
    role?: string;
    requestedRole?: string;
    isActive?: boolean;
    verificationStatus?: string;
    onboardingCompleted?: boolean;
  } | { disabled: true } | null> => {
    requireServerSecret(args.serverSecret);
    const user = await ctx.runQuery(internal.users.getUserByEmail, { email: args.email.trim().toLowerCase() });
    if (!user) return null;

    const isValid = await bcrypt.compare(args.password, user.passwordHash);
    if (!isValid) return null;
    // Only someone who knows the password is told the account is disabled.
    if (user.isActive === false) return { disabled: true as const };

    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  },
});

export const getAuthRecord = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const u = await ctx.db.get(userId);
    return u ? { passwordHash: u.passwordHash, isActive: u.isActive, passwordChangedAt: u.passwordChangedAt } : null;
  },
});

export const setPassword = internalMutation({
  args: { userId: v.id("users"), passwordHash: v.string() },
  handler: async (ctx, { userId, passwordHash }) => {
    await ctx.db.patch(userId, { passwordHash, passwordChangedAt: Date.now() });
  },
});

// Changing a password needs the CURRENT password (a stolen session alone is not enough) and
// ends every older session. Server-only, like login, so our rate limits cannot be skipped.
export const changePassword = action({
  args: { serverSecret: v.string(), token: v.string(), currentPassword: v.string(), newPassword: v.string() },
  handler: async (ctx, args): Promise<{ success: true }> => {
    requireServerSecret(args.serverSecret);
    const session = await verifyJWT(args.token);
    if (!session) throw new Error("Unauthorized: Invalid or expired token");
    const userId = session.userId as Id<"users">;
    const rec = await ctx.runQuery(internal.users.getAuthRecord, { userId });
    if (!rec || rec.isActive === false) throw new Error("Unauthorized: account is disabled");
    if (isSessionRevoked(rec.passwordChangedAt, session.iat)) throw new Error("Unauthorized: session ended by a password change");
    if (!(await bcrypt.compare(args.currentPassword, rec.passwordHash))) throw new Error("Current password is incorrect");
    if (args.newPassword.length < 8 || args.newPassword.length > 128) throw new Error("New password must be 8-128 characters");
    const passwordHash = await bcrypt.hash(args.newPassword, 12);
    await ctx.runMutation(internal.users.setPassword, { userId, passwordHash });
    return { success: true };
  },
});

// Get user by email (admin only - returns full profile)
export const getUserByEmailFull = queryWithAuth({
  args: { email: v.string() },
  handler: async (ctx: any, args: any) => {
    const { userId, email } = args;

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can look up users by email");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q: any) => q.eq("email", email))
      .first();

    if (!user) return null;
    const { passwordHash: _hash, ...safeUser } = user;
    return safeUser;
  },
});

// Update last login for the calling (token-verified) user
export const updateLastLogin = mutationWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    await ctx.db.patch(args.userId, {
      lastLoginAt: Date.now(),
    });
  },
});

// Get user by ID (admin only)
export const getUser = queryWithAuth({
  args: { targetUserId: v.id("users") },
  handler: async (ctx: any, args: any) => {
    const { userId, targetUserId } = args;

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || (currentUser.role !== ROLES.ADMIN)) {
      throw new Error("Unauthorized: Only admins can look up users by ID");
    }

    const targetUser = await ctx.db.get(targetUserId);
    if (!targetUser) return null;
    const { passwordHash: _hash, ...safeUser } = targetUser;
    return safeUser;
  },
});

// Get own profile (any authenticated user) - passwordHash is never returned
export const getSelf = queryWithAuth({
  args: {},
  handler: async (ctx: any, args: any) => {
    const { userId } = args;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const { passwordHash: _hash, ...safeUser } = user;
    return safeUser;
  },
});

// Complete onboarding — saves all profile fields at once for the calling
// (token-verified) user
export const completeOnboarding = mutationWithAuth({
  args: {
    dateOfBirth: v.string(),
    gender: v.string(),
    location: v.object({
      latitude: v.number(),
      longitude: v.number(),
      address: v.optional(v.string()),
      state: v.optional(v.string()),
      district: v.optional(v.string()),
    }),
    bloodGroup: v.string(),
    medicalConditions: v.array(v.string()),
    occupation: v.string(),
  },
  handler: async (ctx: any, args: any) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    const bad = onboardingError({
      ...args,
      latitude: args.location.latitude,
      longitude: args.location.longitude,
    });
    if (bad) throw new Error(bad);
    args.medicalConditions = args.medicalConditions.map(stripControl);
    args.occupation = stripControl(args.occupation);

    await ctx.db.patch(args.userId, {
      onboardingCompleted: true,
      dateOfBirth: args.dateOfBirth,
      gender: args.gender,
      location: args.location,
      bloodGroup: args.bloodGroup,
      medicalConditions: args.medicalConditions,
      occupation: args.occupation,
    });

    return { success: true };
  },
});

// Update own profile — allows authenticated users to update their personal details
// without escalating privileges or modifying sensitive account controls.
export const updateProfile = mutationWithAuth({
  args: {
    name: v.optional(v.string()),
    locationAddress: v.optional(v.string()),
    bloodGroup: v.optional(v.string()),
    occupation: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx: any, args: any) => {
    const { userId, name, locationAddress, bloodGroup, occupation, phone } = args;
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    const patch: any = {};
    if (typeof name === "string") {
      const trimmed = name.trim();
      if (!trimmed || trimmed.length > 100) {
        throw new Error("Name is required and must be under 100 characters");
      }
      patch.name = trimmed;
    }

    if (typeof locationAddress === "string") {
      const trimmedLoc = locationAddress.trim().slice(0, 200);
      patch.location = {
        latitude: user.location?.latitude ?? 0,
        longitude: user.location?.longitude ?? 0,
        address: trimmedLoc,
        state: user.location?.state,
        district: user.location?.district,
      };
    }

    if (typeof bloodGroup === "string") {
      patch.bloodGroup = bloodGroup.trim().slice(0, 10);
    }

    if (typeof occupation === "string") {
      patch.occupation = occupation.trim().slice(0, 100);
    }

    if (typeof phone === "string") {
      const trimmedPhone = phone.trim();
      if (trimmedPhone) {
        const bad = phoneError(trimmedPhone);
        if (bad) throw new Error(bad);
      }
      patch.phone = trimmedPhone;
    }

    // Critical Security Invariant: NEVER permit role, requestedRole, verificationStatus,
    // or isActive to be modified via updateProfile.
    await ctx.db.patch(userId, patch);
    return { success: true };
  },
});