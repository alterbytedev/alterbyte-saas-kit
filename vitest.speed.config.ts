import { fileURLToPath } from "node:url";
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "vitest/config";

loadEnvConfig(process.cwd(), true);
const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/** `npm run speed`. Apart from the other tests, because it needs a database and a production build. */
export default defineConfig({
  test: {
    include: ["tests/speed/*.speed.ts"],
    globalSetup: "tests/speed/database.ts",
    environment: "node",
    // One after the other, or they measure each other.
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
  resolve: { alias: { "@": path("./src"), "server-only": path("./node_modules/server-only/empty.js") } },
});
