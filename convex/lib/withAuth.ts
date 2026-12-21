import { mutation, query } from "../_generated/server";
import { GenericValidator, v } from "convex/values";
import { Id } from "../_generated/dataModel";
import { verifyJWT, isSessionRevoked } from "./jwt";

// Generic over the caller's args shape so the merged { ...args, token }
// object keeps its specific keys in the generated api types, instead of
// collapsing to a bare `Record<string, any>` (which made every field but
// `token` look unknown to typed callers like ConvexHttpClient).
export const queryWithAuth = <ArgsValidator extends Record<string, GenericValidator>>({ args, handler }: {
  args: ArgsValidator;
  handler: (ctx: any, args: any) => Promise<any>;
}) => {
  return query({
    args: { ...args, token: v.string() },
    handler: async (ctx, allArgs: any) => {
      const { token, ...restArgs } = allArgs;
      const user = await verifyJWT(token);

      if (!user) {
        throw new Error("Unauthorized: Invalid or expired token");
      }

      // Re-check the account on every call so a ban or delete takes effect now, not when the token expires.
      const account = await ctx.db.get(user.userId as Id<"users">);
      if (!account || account.isActive === false) {
        throw new Error("Unauthorized: account is disabled");
      }
      if (isSessionRevoked(account.passwordChangedAt, user.iat)) {
        throw new Error("Unauthorized: session ended by a password change");
      }

      return handler(ctx, { ...restArgs, userId: user.userId });
    },
  });
};

export const mutationWithAuth = <ArgsValidator extends Record<string, GenericValidator>>({ args, handler }: {
  args: ArgsValidator;
  handler: (ctx: any, args: any) => Promise<any>;
}) => {
  return mutation({
    args: { ...args, token: v.string() },
    handler: async (ctx, allArgs: any) => {
      const { token, ...restArgs } = allArgs;
      const user = await verifyJWT(token);

      if (!user) {
        throw new Error("Unauthorized: Invalid or expired token");
      }

      // Re-check the account on every call so a ban or delete takes effect now, not when the token expires.
      const account = await ctx.db.get(user.userId as Id<"users">);
      if (!account || account.isActive === false) {
        throw new Error("Unauthorized: account is disabled");
      }
      if (isSessionRevoked(account.passwordChangedAt, user.iat)) {
        throw new Error("Unauthorized: session ended by a password change");
      }

      return handler(ctx, { ...restArgs, userId: user.userId });
    },
  });
};
