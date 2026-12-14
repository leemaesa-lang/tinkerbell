/** Staging-only identity test flows are disabled until a separate staging runtime exists. */
export function isNoPhoneStagingAuthEnabled(_nodeEnv: string | undefined, _enabled: string | undefined): boolean {
  return false;
}

export function isPortOneStagingTestIdentityAllowed(
  _nodeEnv: string | undefined,
  _enabled: string | undefined,
  _audience: "consumer" | "business" | null,
): boolean {
  return false;
}
