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
  "@/lib/server/external-api",
  "@/lib/server/services/user.service",
  "@/lib/server/services/product.service",
  "@/lib/server/services/customer.service",
  "@/lib/server/services/crud-factory",
  "@/lib/server/services/email-verification.service",
].map((name) => ({
  name,
  message: SERVER_ONLY_IMPORT_MESSAGE,
}));

const noServerInClientBundles = {
  name: "no-server-in-client-bundles",
  files: [
    "src/hooks/**/*.{ts,tsx}",
    "src/components/providers/**/*.{ts,tsx}",
    "src/components/**/*.tsx",
  ],
  rules: {
    "no-restricted-imports": ["error", { paths: forbiddenServerOnlyImports }],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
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
