import { defineConfig } from "drizzle-kit";

const connectionString = process.env.MIGRATION_DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error("MIGRATION_DATABASE_URL is required for the production migration config.");
}

/**
 * Reviewed production-only SQL is kept in deploy/mariadb/production-migrations.
 * Do not run `drizzle-kit generate` with this config: the shared schema includes
 * staging-only models; add future production DDL through an explicit reviewed SQL migration.
 */
export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./deploy/mariadb/production-migrations",
  dialect: "mysql",
  dbCredentials: { url: connectionString },
});
