import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://postgres:postgres@localhost:5432/test",
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET ??
        "01234567890123456789012345678901",
      APP_URL: process.env.APP_URL ?? "http://localhost:3000",
    },
    // vmThreads loads the packages once instead of once per file: about 10 seconds less.
    // Not for components: there it mixes up mocks of different files.
    // A pretended browser costs half a second per file, so only where there is a screen.
    // One unit test that needs it starts with `// @vitest-environment jsdom`.
    projects: [
      { extends: true, test: { name: "unit", pool: "vmThreads", environment: "node", include: ["tests/unit/**/*.test.{ts,tsx}"] } },
      { extends: true, test: { name: "component", environment: "jsdom", include: ["tests/component/**/*.test.tsx"] } },
    ],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/*.config.{ts,js,mjs}",
      "tests/e2e/**",
    ],
    globals: true,
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text", "html", "json-summary"],
      /** Focus on server logic; UI routes are mostly covered by E2E. */
      include: ["src/lib/server/**/*.ts"],
      exclude: ["**/generated/**"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Match Next.js `react-server` resolution for `server-only` (see node_modules/server-only/package.json exports).
      "server-only": path.resolve(__dirname, "./node_modules/server-only/empty.js"),
    },
  },
});
