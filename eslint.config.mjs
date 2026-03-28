import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const noServerInClientBundles = {
  name: "no-server-in-client-bundles",
  files: ["src/hooks/**/*.{ts,tsx}", "src/components/providers/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: ["@/lib/server", "@/lib/server/*", "@/lib/server/**"],
            message:
              "Do not import server-only modules from hooks or providers. Use API routes, Server Actions, or pass data from a Server Component.",
          },
        ],
      },
    ],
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
