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
    },
    environment: "jsdom",
    include: ["tests/**/*.{test,spec}.{ts,tsx}"],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/*.config.{ts,js,mjs}",
      "tests/e2e/**",
    ],
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Match Next.js `react-server` resolution for `server-only` (see node_modules/server-only/package.json exports).
      "server-only": path.resolve(__dirname, "./node_modules/server-only/empty.js"),
    },
  },
});
