import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const SERVER_ONLY_IMPORT_MESSAGE =
  "Do not import server-only modules from the client bundle. Use Server Actions from @/lib/server/auth-actions or @/lib/server/platform-actions, API routes, or pass data from a Server Component.";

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
  "@/lib/server/redact",
  "@/lib/server/report-error",
  "@/lib/server/stack-trace",
  "@/lib/server/services/access.service",
  "@/lib/server/services/payment.service",
  "@/lib/server/services/role.service",
  "@/lib/server/permissions",
  "@/lib/server/services/user.service",
  "@/lib/server/services/activity.service",
  "@/lib/server/services/background-task.service",
  "@/lib/server/services/error.service",
  "@/lib/server/services/notification.service",
  "@/lib/server/services/tenant.service",
  "@/lib/server/services/tenancy.service",
  "@/lib/server/services/sso.service",
  "@/lib/server/services/webhook.service",
  "@/lib/server/sso-provider",
  "@/lib/server/sso-tokens",
  "@/lib/server/tenant",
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

/** One way to make and read forms, so every form is checked in the browser and on the server. */
const useSharedForm = {
  name: "use-shared-form",
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-syntax": [
      "error",
      {
        selector: "JSXOpeningElement[name.name='form']:not(:has(JSXAttribute[name.name='noValidate']))",
        message: "Use Form from @/components/ui with a Zod schema. With react-hook-form, add noValidate.",
      },
      {
        selector: "CallExpression[callee.object.name='formData'][callee.property.name=/^get(All)?$/]",
        message: "Read forms with parseForm from @/lib/forms.",
      },
    ],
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

/** One after the other takes as long as all of them together. Most can wait at the same time, or are one query. */
const noWaitingInLoops = {
  name: "no-waiting-in-loops",
  files: ["src/**/*.{ts,tsx}"],
  ignores: [
    // Each step needs the answer of the one before, or stops at the first that is enough.
    "src/hooks/use-auto-save.ts",
    "src/lib/server/call-system.ts",
    "src/lib/server/fetch-picture.ts",
    "src/lib/server/rate-limit.ts",
    "src/lib/server/task-runner.ts",
    "src/lib/server/stack-trace.ts",
  ],
  rules: { "no-await-in-loop": "error" },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  useSharedForm,
  noWaitingInLoops,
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
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    // Python, with packages of its own.
    "services/**",
    // Prisma generated client (build artifact)
    "src/generated/prisma/**",
  ]),
]);

export default eslintConfig;
