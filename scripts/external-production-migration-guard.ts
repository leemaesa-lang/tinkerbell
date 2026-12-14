import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createConnection, type RowDataPacket } from "mysql2/promise";
import { resolveExternalMigrationTarget } from "./external-migration-guard";

export const PRODUCTION_DATABASE_NAME = "tinkerbell_production";
const PRODUCTION_MIGRATION_CONFIG = "drizzle.production.external.config.ts";

type ProductionMigrationEnvironment = {
  MIGRATION_STAGING_ONLY?: string;
  MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA?: string;
};

export function validateProductionMigrationFlags(env: ProductionMigrationEnvironment): void {
  if (env.MIGRATION_STAGING_ONLY !== undefined && env.MIGRATION_STAGING_ONLY !== "false") {
    throw new Error("MIGRATION_STAGING_ONLY must be unset or exactly false for production migrations.");
  }
  if (
    env.MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA !== undefined
    && env.MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA !== "false"
  ) {
    throw new Error("Production baseline migrations never allow an existing Drizzle schema.");
  }
}

export function resolveExternalProductionMigrationTarget(
  rawUrl: string | undefined,
  expectedDatabaseName: string | undefined,
): { url: string; databaseName: string } {
  if (expectedDatabaseName !== PRODUCTION_DATABASE_NAME) {
    throw new Error("MIGRATION_EXPECTED_DATABASE must exactly equal tinkerbell_production.");
  }
  const target = resolveExternalMigrationTarget(rawUrl, expectedDatabaseName);
  const parsed = new URL(target.url);
  if (target.databaseName !== PRODUCTION_DATABASE_NAME) {
    throw new Error("Production migrations are restricted to tinkerbell_production.");
  }
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
    throw new Error("Production migration connections must use the VPS loopback MariaDB listener.");
  }
  return target;
}

export function validateNewProductionSchemaState(tableNames: readonly string[]): void {
  if (tableNames.length !== 0) {
    throw new Error("Production baseline migrations require an empty, dedicated tinkerbell_production schema.");
  }
}

function productionMigrationLockName(): string {
  const digest = createHash("sha256").update(PRODUCTION_DATABASE_NAME).digest("hex").slice(0, 32);
  return `tkb_prod_migrate_${digest}`;
}

async function runProductionMigration(): Promise<void> {
  let target: { url: string; databaseName: string };
  try {
    validateProductionMigrationFlags({
      MIGRATION_STAGING_ONLY: process.env.MIGRATION_STAGING_ONLY,
      MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA: process.env.MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA,
    });
    target = resolveExternalProductionMigrationTarget(
      process.env.MIGRATION_DATABASE_URL,
      process.env.MIGRATION_EXPECTED_DATABASE,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Production migration configuration is invalid.");
    process.exitCode = 1;
    return;
  }

  let connection: Awaited<ReturnType<typeof createConnection>> | undefined;
  let hasLock = false;
  const lockName = productionMigrationLockName();
  try {
    connection = await createConnection(target.url);
    const [databaseRows] = await connection.query<RowDataPacket[]>("SELECT DATABASE() AS databaseName");
    if (databaseRows[0]?.databaseName !== PRODUCTION_DATABASE_NAME) {
      throw new Error("The live MariaDB connection did not select the exact production schema.");
    }
    const [lockRows] = await connection.query<RowDataPacket[]>("SELECT GET_LOCK(?, 30) AS acquired", [lockName]);
    if (Number(lockRows[0]?.acquired) !== 1) {
      throw new Error("Could not acquire the production migration lock within 30 seconds.");
    }
    hasLock = true;
    const [tableRows] = await connection.query<RowDataPacket[]>(
      "SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()",
    );
    validateNewProductionSchemaState(tableRows.map(row => String(row.tableName)));
    console.info("Production target and empty-schema preflight passed; applying the production-only migration journal.");

    const result = spawnSync(
      "pnpm",
      ["exec", "drizzle-kit", "migrate", `--config=${PRODUCTION_MIGRATION_CONFIG}`],
      { cwd: resolve(process.cwd()), env: process.env, stdio: "inherit" },
    );
    if (result.error) {
      console.error("Could not start the production-only Drizzle migration command.");
      process.exitCode = 1;
    } else {
      process.exitCode = result.status ?? 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const safeMessages = [
      "The live MariaDB connection did not select the exact production schema.",
      "Could not acquire the production migration lock within 30 seconds.",
      "Production baseline migrations require an empty, dedicated tinkerbell_production schema.",
    ];
    console.error(
      safeMessages.find(safeMessage => message.startsWith(safeMessage))
        ?? "Production migration connection/preflight failed; no migration command was started.",
    );
    process.exitCode = 1;
  } finally {
    if (connection && hasLock) {
      try {
        await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
      } catch {
        // Closing the connection releases the MariaDB named lock.
      }
    }
    await connection?.end().catch(() => undefined);
  }
}

function isMainModule(): boolean {
  const invokedPath = process.argv[1];
  if (!invokedPath) return false;
  try {
    return resolve(invokedPath) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}

if (isMainModule()) {
  void runProductionMigration();
}
