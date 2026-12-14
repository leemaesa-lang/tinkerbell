import { TRPCError } from "@trpc/server";

/**
 * This middleware is a no-op for the existing production service. Staging is
 * not provisioned, so staging-mode requests are hidden until a separate runtime
 * and verified request identity boundary are implemented.
 */
export async function assertStagingRequestIdentity(_ctx: unknown, path: string): Promise<void> {
  void path;
  if (process.env.NODE_ENV !== "staging") return;
  throw new TRPCError({ code: "NOT_FOUND", message: "Not Found" });
}
