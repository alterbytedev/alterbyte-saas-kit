import "server-only";

import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { deleteSessionCookie, setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

/** Holds the session of the super admin while they look at the site as someone else. Signed, and not readable by scripts. */
export const IMPERSONATOR_COOKIE = "impersonator";

/** Looking as someone else ends by itself after this long. */
const HOURS = 1;

/**
 * Super admins look at the site as one of its people, to find what they see. Only super admins can start it,
 * never as another super admin, and each start is written to the log. See docs/ai/backend.md#second-step-passkeys-and-looking-as-someone-else
 */
export const impersonation = () => ({
  id: "impersonation",
  endpoints: {
    startImpersonating: createAuthEndpoint(
      "/impersonation/start",
      { method: "POST", body: z.object({ userId: z.string().min(1) }), use: [sessionMiddleware] },
      async (ctx) => {
        const me = ctx.context.session.user as { id: string; superAdmin?: boolean | null };
        if (me.superAdmin !== true) throw new APIError("FORBIDDEN", { message: "Only a super admin can do this." });
        if (ctx.body.userId === me.id) throw new APIError("BAD_REQUEST", { message: "That is you already." });
        if (await ctx.getSignedCookie(IMPERSONATOR_COOKIE, ctx.context.secret)) {
          throw new APIError("BAD_REQUEST", { message: "You are looking as someone else already. Stop that first." });
        }
        const target = await ctx.context.internalAdapter.findUserById(ctx.body.userId);
        if (!target) throw new APIError("NOT_FOUND", { message: "That person does not exist." });
        if ((target as { superAdmin?: boolean | null }).superAdmin === true) {
          throw new APIError("FORBIDDEN", { message: "Super admins cannot be looked at as someone else." });
        }

        const session = await ctx.context.internalAdapter.createSession(
          target.id,
          true,
          { expiresAt: new Date(Date.now() + HOURS * 60 * 60 * 1000) },
          true,
        );
        if (!session) throw new APIError("INTERNAL_SERVER_ERROR", { message: "Could not start. Try again." });

        await ctx.setSignedCookie(IMPERSONATOR_COOKIE, ctx.context.session.session.token, ctx.context.secret, {
          ...ctx.context.authCookies.sessionToken.attributes,
          maxAge: HOURS * 60 * 60,
        });
        deleteSessionCookie(ctx);
        await setSessionCookie(ctx, { session, user: target }, true);
        console.info(JSON.stringify({ kind: "impersonation", action: "start", by: me.id, of: target.id, at: new Date().toISOString() }));
        return ctx.json({ ok: true });
      },
    ),
    stopImpersonating: createAuthEndpoint(
      "/impersonation/stop",
      { method: "POST", use: [sessionMiddleware] },
      async (ctx) => {
        const adminToken = await ctx.getSignedCookie(IMPERSONATOR_COOKIE, ctx.context.secret);
        if (!adminToken) throw new APIError("BAD_REQUEST", { message: "You are not looking as someone else." });
        ctx.setSignedCookie(IMPERSONATOR_COOKIE, "", ctx.context.secret, { ...ctx.context.authCookies.sessionToken.attributes, maxAge: 0 });

        const admin = await ctx.context.internalAdapter.findSession(adminToken);
        const current = ctx.context.session.session.token;
        await ctx.context.internalAdapter.deleteSession(current);
        if (!admin || (admin.user as { superAdmin?: boolean | null }).superAdmin !== true) {
          deleteSessionCookie(ctx);
          throw new APIError("FORBIDDEN", { message: "Your session as a super admin has ended. Sign in again." });
        }
        await setSessionCookie(ctx, admin, false);
        return ctx.json({ ok: true });
      },
    ),
  },
});
