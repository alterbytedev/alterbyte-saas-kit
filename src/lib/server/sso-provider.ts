import "server-only";

import type { GenericOAuthConfig } from "better-auth/plugins/generic-oauth";
import { decodeJwt } from "jose";
import type { sso as settings } from "@/config/sso";
import { MAX_NAME } from "@/lib/validation/user";
import { reportError } from "./report-error";
import { SSO_PROVIDER } from "./services/sso.service";
import { readSignInToken } from "./sso-tokens";

/** Without a name there, the first part of the address, as for people who sign up here. */
const getName = (name: string | undefined, email: string) => (name?.trim() || email.split("@")[0]).slice(0, MAX_NAME);

/**
 * The other website for Better Auth. Both ways go through the same steps, so both
 * have its protection: `state` against a sign-in that someone else started, and
 * a secret of this browser (PKCE) that the answer has to fit.
 */
export function getSsoProvider(sso: NonNullable<typeof settings>): GenericOAuthConfig {
  // Only what is needed. Nothing else that the other website says is taken over.
  const mapProfileToUser: GenericOAuthConfig["mapProfileToUser"] = ({ name, email }) => ({ name: getName(name, email ?? ""), image: undefined });
  if (sso.way === "oidc") {
    return {
      providerId: SSO_PROVIDER,
      clientId: sso.clientId,
      clientSecret: sso.clientSecret,
      discoveryUrl: `${sso.issuer}/.well-known/openid-configuration`,
      requireIdTokenVerification: true,
      scopes: ["openid", "email", "profile"],
      disableProviderLogout: true,
      mapProfileToUser,
    };
  }
  return {
    providerId: SSO_PROVIDER,
    clientId: "sso",
    authorizationUrl: sso.loginUrl,
    // The other website sends its signed token where OAuth has a code.
    getToken: async ({ code, codeVerifier }) => {
      try {
        await readSignInToken(code, codeVerifier);
      } catch (error) {
        // The reason helps whoever builds the other website. The person only sees that it did not work.
        await reportError(error, "sso");
        throw error;
      }
      return { idToken: code };
    },
    getUserInfo: async ({ idToken }) => {
      const { sub, email, email_verified, name } = decodeJwt<{ email: string; email_verified?: boolean; name?: string }>(idToken!);
      return { id: sub!, email, emailVerified: email_verified === true, name: name ?? "" };
    },
    mapProfileToUser,
  };
}
