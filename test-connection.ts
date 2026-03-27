import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  try {
    const userCount = await prisma.user.count();
    console.log("SUCCESS! User count:", userCount);
  } catch (error) {
    console.error("FAILURE! Could not connect to database:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
