import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { ROLES } from "./roles";

// One-time migration: collapse the old 5-role system (super-admin, admin,
// health-worker, community-user, public) into the new 3-role system
// (admin, health-worker, public-user). Run once via `npx convex run migrations:mergeRoles`
// after deploying the new convex/roles.ts.
export const mergeRoles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();

    const roleMap: Record<string, string> = {
      "super-admin": ROLES.ADMIN,
      "admin": ROLES.ADMIN,
      "health-worker": ROLES.HEALTH_WORKER,
      "community-user": ROLES.PUBLIC_USER,
      "public": ROLES.PUBLIC_USER,
    };

    let updated = 0;

    for (const user of users) {
      const patch: { role?: string; requestedRole?: string } = {};

      if (user.role && roleMap[user.role] && roleMap[user.role] !== user.role) {
        patch.role = roleMap[user.role];
      }
      if (
        user.requestedRole &&
        roleMap[user.requestedRole] &&
        roleMap[user.requestedRole] !== user.requestedRole
      ) {
        patch.requestedRole = roleMap[user.requestedRole];
      }

      if (Object.keys(patch).length > 0) {
        await ctx.db.patch(user._id, patch);
        updated++;
      }
    }

    return { totalUsers: users.length, updated };
  },
});

// Lowercases stored emails (sign-up and login now lowercase, so mixed-case accounts could not log in).
// Run with {dryRun:true} first. Two accounts that differ only by case are reported, never merged.
export const normalizeEmails = internalMutation({
  args: { dryRun: v.boolean() },
  handler: async (ctx, { dryRun }) => {
    const users = await ctx.db.query("users").collect();
    const taken = new Set(users.map((u) => u.email));
    const changed: string[] = [];
    const conflicts: string[] = [];
    for (const u of users) {
      const lower = u.email.trim().toLowerCase();
      if (lower === u.email) continue;
      if (taken.has(lower)) { conflicts.push(u.email); continue; }
      changed.push(u.email);
      taken.add(lower);
      if (!dryRun) await ctx.db.patch(u._id, { email: lower });
    }
    return { totalUsers: users.length, wouldChangeOrChanged: changed.length, conflicts };
  },
});
