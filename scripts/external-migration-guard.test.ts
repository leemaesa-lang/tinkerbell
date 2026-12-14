import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  resolveExternalMigrationTarget,
  validateExternalMigrationTargetName,
  validateExternalMigrationSchemaState,
} from "./external-migration-guard";

const externalMigrationDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../deploy/mariadb/migrations");

describe("external migration safety guard", () => {
  it("requires an exact dedicated MariaDB database name", () => {
    expect(
      resolveExternalMigrationTarget("mysql://db.example.invalid:3306/tinkerbell", "tinkerbell"),
    ).toEqual({
      url: "mysql://db.example.invalid:3306/tinkerbell",
      databaseName: "tinkerbell",
    });
    expect(() => resolveExternalMigrationTarget(undefined, "tinkerbell")).toThrow(/MIGRATION_DATABASE_URL/);
    expect(() =>
      resolveExternalMigrationTarget("mysql://db.example.invalid:3306/another", "tinkerbell"),
    ).toThrow(/does not match/);
    expect(() => resolveExternalMigrationTarget("postgres://db.internal/tinkerbell", "tinkerbell")).toThrow(/mysql:\/\//);
  });

  it("keeps external migration foreign-key identifiers within MariaDB's 64-character limit", () => {
    const overlengthNames = readdirSync(externalMigrationDirectory)
      .filter(fileName => fileName.endsWith(".sql"))
      .flatMap(fileName => {
        const sql = readFileSync(resolve(externalMigrationDirectory, fileName), "utf8");
        return [...sql.matchAll(/(?:ADD\s+CONSTRAINT|DROP\s+FOREIGN\s+KEY)\s+`([^`]+)`/gi)]
          .map(([, identifier]) => ({ fileName, identifier }))
          .filter(({ identifier }) => identifier.length > 64);
      });

    expect(overlengthNames).toEqual([]);
  });

  it("requires a delimited test/stage DB name when explicitly running staging-only migrations", () => {
    expect(() => validateExternalMigrationTargetName("tinkerbell-stage", true)).not.toThrow();
    expect(() => validateExternalMigrationTargetName("tkb_test_db", true)).not.toThrow();
    expect(() => validateExternalMigrationTargetName("tinkerbell", true)).toThrow(/MIGRATION_STAGING_ONLY/);
    expect(() => validateExternalMigrationTargetName("tinkerbell", false)).not.toThrow();
  });

  it("allows the initial baseline only on an empty schema", () => {
    expect(() => validateExternalMigrationSchemaState([], false)).not.toThrow();
    expect(() => validateExternalMigrationSchemaState(["business_stores"], false)).toThrow(/non-empty database/);
  });

  it("requires explicit confirmation before following a Drizzle-managed schema", () => {
    expect(() => validateExternalMigrationSchemaState(["__drizzle_migrations"], false)).toThrow(/already exists/);
    expect(() =>
      validateExternalMigrationSchemaState(["__drizzle_migrations", "business_stores"], true),
    ).not.toThrow();
  });

  it("does not treat an unrelated table as a migration journal", () => {
    expect(() =>
      validateExternalMigrationSchemaState(["business_stores", "drizzle_migrations"], true),
    ).toThrow(/without the Drizzle journal/);
  });
});
