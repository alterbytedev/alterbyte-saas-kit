import "server-only";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import { twoFactor } from "better-auth/plugins/two-factor";
import { passkey } from "@better-auth/passkey";
import { impersonation } from "./impersonation";
import { hashPassword, verifyPassword } from "./password";
import { prisma } from "./prisma";
import { checkAuthRateLimit } from "./rate-limit";
import { env } from "@/config/env";
import { sso } from "@/config/sso";
import { siteConfig } from "@/config/site";
import { MAX_NAME, SIGNUP_CLOSED } from "@/lib/validation/user";

const TURNED_OFF = "This is turned off for this site. Ask an admin to allow it.";
import { sendInBackground, sendPasswordResetEmail, sendVerificationEmailLink } from "./email";
import { reportError } from "./report-error";
import { recordError } from "./services/error.service";
import { notify, PASSWORD_CHANGED } from "./services/notification.service";
import { getRefusal, getSsoSession, SSO_PROVIDER } from "./services/sso.service";
import { isSignupAllowed, joinOnlyTenant } from "./services/tenancy.service";
import { isForgotPasswordEnabled, isPasskeyAllowed, isTwoFactorAllowed } from "./site-config";
import { getSsoProvider } from "./sso-provider";

/** When APP_URL uses `localhost` but the user opens `127.0.0.1` (or the reverse), POST /sign-out fails CSRF origin checks unless both are trusted. */
function alternateLoopbackOrigin(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "localhost") {
      u.hostname = "127.0.0.1";
      return u.origin;
    }
    if (u.hostname === "127.0.0.1") {
      u.hostname = "localhost";
      return u.origin;
    }
  } catch {
    return null;
  }
  return null;
}

const siblingLoopbackOrigin = alternateLoopbackOrigin(env.BETTER_AUTH_URL);

/** Better Auth logs these at `error` on failed email/password sign-in; that is expected UX noise, not a server fault. */
const QUIET_EMAIL_PASSWORD_SIGN_IN_ERRORS = new Set([
  "User not found",
  "Credential account not found",
  "Password not found",
  "Invalid password",
]);

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: siblingLoopbackOrigin ? [siblingLoopbackOrigin] : [],
  logger: {
    level: "warn",
    log(level, message, ...args) {
      if (
        level === "error" &&
        typeof message === "string" &&
        QUIET_EMAIL_PASSWORD_SIGN_IN_ERRORS.has(message)
      ) {
        return;
      }
      const ts = new Date().toISOString();
      const line = `${ts} ${level.toUpperCase()} [Better Auth]: ${String(message)}`;
      if (level === "error") {
        console.error(line, ...args);
        // Better Auth answers with a vague message, so this is where the cause is known.
        const cause = args.find((arg) => arg instanceof Error && !(arg instanceof APIError));
        if (cause) void recordError(cause, { source: "server", kind: "auth" });
      }
      else if (level === "warn") console.warn(line, ...args);
      else console.log(line, ...args);
    },
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  // nextCookies has to be the last one.
  plugins: [
    ...(sso ? [genericOAuth({ config: [getSsoProvider(sso)] })] : []),
    // Both are off for everyone until an admin allows them, see isTwoFactorAllowed and isPasskeyAllowed.
    twoFactor({ issuer: siteConfig.name }),
    impersonation(),
    passkey({ rpName: siteConfig.name, rpID: new URL(env.BETTER_AUTH_URL).hostname, origin: new URL(env.BETTER_AUTH_URL).origin }),
    // nextCookies has to be the last one.
    nextCookies(),
  ],
  advanced: { backgroundTasks: { handler: sendInBackground } },
  hooks: {
    // Here and not in the forms, because /api/auth can be called without them.
    before: createAuthMiddleware(async (ctx) => {
      const limit = await checkAuthRateLimit(ctx.path, ctx.headers, ctx.body?.email);
      if (limit.error) {
        throw new APIError("TOO_MANY_REQUESTS", { message: limit.error });
      }
      // Better Auth has no limits of its own, and others see these in lists.
      const { name, image } = (ctx.body ?? {}) as { name?: unknown; image?: unknown };
      if (String(name ?? "").length > MAX_NAME || String(image ?? "").length > 2000) {
        throw new APIError("BAD_REQUEST", { message: `Use at most ${MAX_NAME} characters for the name.` });
      }
      if (ctx.path === "/sign-up/email" && !(await isSignupAllowed(ctx.body?.email))) {
        throw new APIError("FORBIDDEN", { message: SIGNUP_CLOSED });
      }
      // Only new ones are refused: people who added a second step keep needing it, so an admin cannot lock them out.
      if (ctx.path === "/two-factor/enable" && !(await isTwoFactorAllowed())) {
        throw new APIError("FORBIDDEN", { message: TURNED_OFF });
      }
      if (ctx.path.startsWith("/passkey/") && !(await isPasskeyAllowed())) {
        throw new APIError("FORBIDDEN", { message: TURNED_OFF });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Without this the account still works: the person waits on /welcome for an invitation.
        after: (user) => joinOnlyTenant(user).catch((error: unknown) => reportError(error, "join-tenant")),
      },
    },
    session: {
      create: {
        before: async (session, ctx) =>
          ctx?.path === "/callback/:id" && ctx.params?.id === SSO_PROVIDER
            ? { data: { ...session, ssoSession: await getSsoSession(session.userId) } }
            : undefined,
      },
    },
  },
  session: {
    additionalFields: { ssoSession: { type: "string", required: false, input: false, returned: false } },
  },
  user: {
    // Before an account is made, linked or used through the other website.
    validateUserInfo: async ({ user, source }) => {
      if (source.oauth?.providerId !== SSO_PROVIDER) return;
      const isNew = source.action === "create-user";
      const refusal = await getRefusal({ id: user.id, email: user.email ?? "", emailVerified: user.emailVerified === true }, isNew);
      return refusal ? { error: refusal } : undefined;
    },
    additionalFields: {
      superAdmin: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url, token }) => {
      const allowed = await isForgotPasswordEnabled();
      if (!allowed) {
        await prisma.verification.deleteMany({
          where: { identifier: `reset-password:${token}` },
        });
        return;
      }
      await sendPasswordResetEmail(user.email, url);
    },
    // The link only goes to the address of the account, so using it proves the address.
    onPasswordReset: async ({ user }) => {
      // The first password of an account that an admin made is no news.
      if (user.emailVerified) await notify([user.id], PASSWORD_CHANGED);
      else await (await auth.$context).internalAdapter.updateUser(user.id, { emailVerified: true });
    },
    password: { hash: hashPassword, verify: verifyPassword },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      sendInBackground(sendVerificationEmailLink(user.email, url));
    },
  },
});
