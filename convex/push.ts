"use node";
/** Sends the reminder. In Node because web-push signs and encrypts with Node's own crypto. */
import { v } from "convex/values";
import { sendNotification } from "web-push";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, internalAction } from "./_generated/server";

/** Nothing about the day itself: a notification can show on a locked phone. */
const MESSAGE = JSON.stringify({ title: "How was today?", body: "Rate it, and add a photo or something you learned.", url: "/" });
/** A phone that was off gets it if it comes back within two hours, not the next morning. */
const KEEP_FOR_S = 2 * 3600;
const RETRIES = 2;

export const send = internalAction({
  args: { devices: v.array(v.id("pushDevices")), attempt: v.number() },
  handler: async (ctx, { devices, attempt }): Promise<null> => {
    const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env;
    if (!publicKey || !privateKey) return null;
    const to = await ctx.runQuery(internal.reminder.addresses, { devices });
    const [gone, failed]: Id<"pushDevices">[][] = [[], []];
    await Promise.all(to.map(async (d) => {
      try {
        await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, MESSAGE, {
          vapidDetails: { subject: "https://heybits.vikrantbhat.com", publicKey, privateKey }, TTL: KEEP_FOR_S, urgency: "high", topic: "evening", timeout: 10_000,
        });
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(d._id);
        else { console.error("Reminder not sent", status ?? (e as Error).message); failed.push(d._id); }
      }
    }));
    if (gone.length) await ctx.runMutation(internal.reminder.drop, { devices: gone });
    if (failed.length && attempt < RETRIES) await ctx.scheduler.runAfter(60_000 * (attempt + 1), internal.push.send, { devices: failed, attempt: attempt + 1 });
    return null;
  },
});
