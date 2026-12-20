import "dotenv/config";
import { defineConfig, env } from "@prisma/config";
import { toDirectConnection } from "./src/lib/server/database-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Only for commands such as migrate. The app itself uses DATABASE_URL as it is.
    url: toDirectConnection(env("DATABASE_URL")),
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
