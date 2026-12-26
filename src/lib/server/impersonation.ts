import "server-only";

import type { GenericEndpointContext } from "better-auth";
import { APIError, createAuthEndpoint, createAuthMiddleware, sessionMiddleware } from "better-auth/api";
import { deleteSessionCookie, setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

/** Holds the session of the super admin while they look at the site as someone else. Signed, and not readable by scripts. */
export const IMPERSONATOR_COOKIE = "impersonator";

/** Looking as someone else ends by itself after this long. */
const HOURS = 1;

/** The cookie holds two sessions: the one of the super admin, and the one they look with. */
const SEPARATOR = ".";

/**
 * The session of the super admin, but only together with the session it was made for. Without that check, whoever
 * signs in next on this browser could press "Back to my account" and be the super admin.
 */
async function readAdminToken(ctx: GenericEndpointContext, currentToken: string): Promise<string | null> {
  const value = await ctx.getSignedCookie(IMPERSONATOR_COOKIE, ctx.context.secret);
  if (!value) return null;
  const [adminToken, lookingToken] = value.split(SEPARATOR);
  return adminToken && lookingToken === currentToken ? adminToken : null;
}

function clearCookie(ctx: GenericEndpointContext) {
  ctx.setCookie(IMPERSONATOR_COOKIE, "", { ...ctx.context.authCookies.sessionToken.attributes, maxAge: 0 });
}

/**
 * Super admins look at the site as one of its people, to find what they see. Only super admins can start it,
 * never as another super admin, and each start is in the activity log of the tenant. See docs/ai/backend.md#second-step-passkeys-and-looking-as-someone-else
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

        await ctx.setSignedCookie(IMPERSONATOR_COOKIE, `${ctx.context.session.session.token}${SEPARATOR}${session.token}`, ctx.context.secret, {
          ...ctx.context.authCookies.sessionToken.attributes,
          maxAge: HOURS * 60 * 60,
        });
        deleteSessionCookie(ctx);
        await setSessionCookie(ctx, { session, user: target }, true);
        return ctx.json({ email: target.email });
      },
    ),
    /** Whether this session is one that a super admin looks with. */
    isImpersonating: createAuthEndpoint(
      "/impersonation/status",
      { method: "GET", use: [sessionMiddleware] },
      async (ctx) => ctx.json({ active: (await readAdminToken(ctx, ctx.context.session.session.token)) !== null }),
    ),
    stopImpersonating: createAuthEndpoint(
      "/impersonation/stop",
      { method: "POST", use: [sessionMiddleware] },
      async (ctx) => {
        const current = ctx.context.session.session.token;
        const adminToken = await readAdminToken(ctx, current);
        clearCookie(ctx);
        if (!adminToken) throw new APIError("BAD_REQUEST", { message: "You are not looking as someone else." });

        const admin = await ctx.context.internalAdapter.findSession(adminToken);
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
  hooks: {
    before: [
      {
        // Signing out while looking as someone else ends both sessions, so nothing is left for the next person.
        matcher: (ctx: { path?: string }) => ctx.path === "/sign-out",
        handler: createAuthMiddleware(async (ctx) => {
          const current = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
          const adminToken = current ? await readAdminToken(ctx, current) : null;
          if (adminToken) await ctx.context.internalAdapter.deleteSession(adminToken);
          clearCookie(ctx);
        }),
      },
      {
        // A passkey or a second step made now would stay with the account after looking has ended.
        matcher: (ctx: { path?: string }) => /^\/(passkey|two-factor)\//.test(ctx.path ?? ""),
        handler: createAuthMiddleware(async (ctx) => {
          const current = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
          if (current && (await readAdminToken(ctx, current))) {
            throw new APIError("FORBIDDEN", { message: "You cannot change how someone else signs in." });
          }
        }),
      },
    ],
  },
});
