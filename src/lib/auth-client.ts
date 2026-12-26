"use client";

import { createAuthClient } from "better-auth/react";
import { passkeyClient } from "@better-auth/passkey/client";
import { twoFactorClient } from "better-auth/client/plugins";

/** Browser side of the sign-in extras: passkeys and the second step. The server decides what is allowed. */
export const authClient = createAuthClient({
  plugins: [passkeyClient(), twoFactorClient()],
});
