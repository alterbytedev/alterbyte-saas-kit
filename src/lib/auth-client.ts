"use client";

import { createAuthClient } from "better-auth/client";

/** Not used yet. For sign-in that starts in the browser, such as Google: see the developer guide. */
export const authClient = createAuthClient({
  baseURL: typeof window === "undefined" ? undefined : window.location.origin,
});
