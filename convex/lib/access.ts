import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * The signed-in user, or null. A token outlives its user for up to its expiry, so a user deleted
 * (Delete account) counts as signed out at once. (UnFuel's rule.)
 */
export async function currentUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users"> | null> {
  const id = await getAuthUserId(ctx);
  return id ? await ctx.db.get("users", id) : null;
}

export async function requireUserId(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const user = await currentUser(ctx);
  if (!user) throw new ConvexError("You need to be signed in");
  return user._id;
}
