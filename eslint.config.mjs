import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const SERVER_ONLY_IMPORT_MESSAGE =
  "Do not import server-only modules from the client bundle. Use Server Actions from @/lib/server/auth-actions or @/lib/server/admin-actions, API routes, or pass data from a Server Component.";

/** Explicit list: new modules under lib/server get `import \"server-only\"` so the build fails if pulled into a client bundle. */
const forbiddenServerOnlyImports = [
  "@/lib/server",
  "@/lib/server/prisma",
  "@/lib/server/auth",
  "@/lib/server/r2",
  "@/lib/server/api-helpers",
  "@/lib/server/rate-limit",
  "@/lib/server/site-config",
  "@/lib/server/email",
  "@/lib/server/services/access.service",
  "@/lib/server/services/role.service",
  "@/lib/server/services/user.service",
  "@/lib/server/services/crud-factory",
  "@/lib/server/better-auth",
].map((name) => ({
  name,
  message: SERVER_ONLY_IMPORT_MESSAGE,
}));

/** The shared Link adds the top loading bar, so every page (new ones too) gets it. */
const nextLinkImport = {
  name: "next/link",
  message: "Use Link or ButtonLink from @/components/ui so navigation shows the loading bar.",
};

const useSharedLink = {
  name: "use-shared-link",
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": ["error", { paths: [nextLinkImport] }],
  },
};

const noServerInClientBundles = {
  name: "no-server-in-client-bundles",
  files: [
    "src/hooks/**/*.{ts,tsx}",
    "src/components/providers/**/*.{ts,tsx}",
    "src/components/**/*.tsx",
  ],
  rules: {
    "no-restricted-imports": ["error", { paths: [...forbiddenServerOnlyImports, nextLinkImport] }],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  useSharedLink,
  // After useSharedLink: the last matching block replaces the rule options.
  noServerInClientBundles,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Prisma generated client (build artifact)
    "src/generated/prisma/**",
  ]),
]);

export default eslintConfig;
