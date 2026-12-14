import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolvePrivateCredentialsPath } from "./private-credentials-path";

let testRoot = "";
let repositoryRoot = "";

beforeEach(async () => {
  testRoot = await mkdtemp(join(tmpdir(), "tinkerbell-credentials-path-"));
  repositoryRoot = join(testRoot, "repo");
  await mkdir(repositoryRoot);
});

afterEach(async () => {
  if (testRoot) await rm(testRoot, { recursive: true, force: true });
});

describe("private staging credentials path", () => {
  it("allows a new target whose resolved parent is outside the repository", async () => {
    const requested = join(testRoot, "private", "credentials.txt");
    await mkdir(join(testRoot, "private"));
    await expect(resolvePrivateCredentialsPath(requested, repositoryRoot)).resolves.toBe(requested);
  });

  it("rejects a target inside the source repository", async () => {
    await expect(resolvePrivateCredentialsPath(join(repositoryRoot, "credentials.txt"), repositoryRoot))
      .rejects.toThrow("Credentials must be written outside the source repository");
  });

  it("rejects a repository path reached through a symlinked parent", async () => {
    const alias = join(testRoot, "repo-alias");
    await symlink(repositoryRoot, alias, "dir");
    await expect(resolvePrivateCredentialsPath(join(alias, "credentials.txt"), repositoryRoot))
      .rejects.toThrow("Credentials must be written outside the source repository");
  });
});
