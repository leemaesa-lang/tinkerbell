import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createConnection, type RowDataPacket } from "mysql2/promise";

const MIGRATIONS_TABLE = "__drizzle_migrations";
const STAGING_DATABASE_NAME_PATTERN = /(?:^|[-_])(?:test|testing|stage|staging)(?:$|[-_])/i;

export function resolveExternalMigrationTarget(
  rawUrl: string | undefined,
  expectedDatabaseName: string | undefined,
): { url: string; databaseName: string } {
  if (!rawUrl || rawUrl.trim() !== rawUrl || !expectedDatabaseName || expectedDatabaseName.trim() !== expectedDatabaseName) {
    throw new Error("Set MIGRATION_DATABASE_URL and MIGRATION_EXPECTED_DATABASE to the exact dedicated MariaDB database.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("MIGRATION_DATABASE_URL is not a valid MariaDB connection URL.");
  }

  if (parsed.protocol !== "mysql:") {
    throw new Error("MIGRATION_DATABASE_URL must use the mysql:// protocol.");
  }

  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!databaseName || databaseName.includes("/") || databaseName !== expectedDatabaseName) {
    throw new Error("The database path in MIGRATION_DATABASE_URL does not match MIGRATION_EXPECTED_DATABASE.");
  }

  return { url: rawUrl, databaseName };
}

export function validateExternalMigrationTargetName(databaseName: string, stagingOnly: boolean): void {
  if (stagingOnly && !STAGING_DATABASE_NAME_PATTERN.test(databaseName)) {
    throw new Error("MIGRATION_STAGING_ONLY=true requires a database name containing a delimited test/stage token.");
  }
}

export function validateExternalMigrationSchemaState(
  tableNames: readonly string[],
  allowExistingDrizzleSchema: boolean,
): void {
  if (tableNames.length === 0) return;

  const hasDrizzleJournal = tableNames.some((name) => name.toLowerCase() === MIGRATIONS_TABLE);
  if (!hasDrizzleJournal) {
    throw new Error("Refusing to migrate a non-empty database without the Drizzle journal. Use a new empty database; no DDL was run.");
  }

  if (!allowExistingDrizzleSchema) {
    throw new Error("A Drizzle-managed schema already exists. Back it up and set MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA=true only for an intentional follow-up migration.");
  }
}

function migrationLockName(databaseName: string): string {
  const digest = createHash("sha256").update(databaseName).digest("hex").slice(0, 32);
  return `tkb_migrate_${digest}`;
}

async function runExternalMigration(): Promise<void> {
  let target: { url: string; databaseName: string };
  try {
    target = resolveExternalMigrationTarget(
      process.env.MIGRATION_DATABASE_URL,
      process.env.MIGRATION_EXPECTED_DATABASE,
    );
    const stagingOnly = process.env.MIGRATION_STAGING_ONLY;
    if (stagingOnly !== undefined && stagingOnly !== "true" && stagingOnly !== "false") {
      throw new Error("MIGRATION_STAGING_ONLY must be exactly true or false.");
    }
    validateExternalMigrationTargetName(target.databaseName, stagingOnly === "true");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "External migration configuration is invalid.");
    process.exitCode = 1;
    return;
  }

  const allowExistingDrizzleSchema = process.env.MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA === "true";
  let connection: Awaited<ReturnType<typeof createConnection>> | undefined;
  let hasLock = false;
  const lockName = migrationLockName(target.databaseName);

  try {
    connection = await createConnection(target.url);
    const [lockRows] = await connection.query<RowDataPacket[]>("SELECT GET_LOCK(?, 30) AS acquired", [lockName]);
    if (Number(lockRows[0]?.acquired) !== 1) {
      throw new Error("Could not acquire the external migration lock within 30 seconds.");
    }
    hasLock = true;

    const [tableRows] = await connection.query<RowDataPacket[]>(
      "SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()",
    );
    const tableNames = tableRows.map((row) => String(row.tableName));
    validateExternalMigrationSchemaState(tableNames, allowExistingDrizzleSchema);

    console.info("External migration preflight passed. Starting the one-shot Drizzle migration.");
    const result = spawnSync(
      "pnpm",
      ["exec", "drizzle-kit", "migrate", "--config=drizzle.external.config.ts"],
      { cwd: resolve(process.cwd()), env: process.env, stdio: "inherit" },
    );

    if (result.error) {
      console.error("Could not start the Drizzle migration command.");
      process.exitCode = 1;
    } else {
      process.exitCode = result.status ?? 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const safeMessages = [
      "Could not acquire the external migration lock within 30 seconds.",
      "Refusing to migrate a non-empty database without the Drizzle journal. Use a new empty database; no DDL was run.",
      "A Drizzle-managed schema already exists. Back it up and set MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA=true only for an intentional follow-up migration.",
    ];
    console.error(
      safeMessages.find((safeMessage) => message.startsWith(safeMessage)) ??
        "External migration connection/preflight failed; no Drizzle migration command was started. Verify network and MariaDB access without sharing the DSN.",
    );
    process.exitCode = 1;
  } finally {
    if (connection && hasLock) {
      try {
        await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
      } catch {
        // Closing the connection releases the server-side named lock.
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
  void runExternalMigration();
}
