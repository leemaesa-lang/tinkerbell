import { defineConfig } from "drizzle-kit";

const connectionString = process.env.MIGRATION_DATABASE_URL?.trim() || process.env.DATABASE_URL;

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./deploy/mariadb/migrations",
  dialect: "mysql",
  ...(connectionString ? { dbCredentials: { url: connectionString } } : {}),
});
