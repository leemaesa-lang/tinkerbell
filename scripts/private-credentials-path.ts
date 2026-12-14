import { realpath } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";

export async function resolvePrivateCredentialsPath(
  requestedPath: string,
  repositoryRoot: string,
  workingDirectory = process.cwd(),
): Promise<string> {
  const unresolvedTarget = resolve(workingDirectory, requestedPath);
  const [realRepositoryRoot, realParent] = await Promise.all([
    realpath(repositoryRoot),
    realpath(dirname(unresolvedTarget)),
  ]);
  const targetPath = resolve(realParent, basename(unresolvedTarget));
  const relativePath = relative(realRepositoryRoot, targetPath);
  const isInsideRepository = relativePath === ""
    || (!isAbsolute(relativePath) && relativePath !== ".." && !relativePath.startsWith(`..${sep}`));
  if (isInsideRepository) {
    throw new Error("Credentials must be written outside the source repository; no database connection or writes were performed.");
  }
  return targetPath;
}
