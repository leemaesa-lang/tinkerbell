/** Staging runtime remains unavailable until an isolated staging service is provisioned. */
export async function getStagingModeForRequest(_userOpenId: string, _requestHost?: string): Promise<null> {
  return null;
}

export async function isStagingRuntimeReadyForHost(_requestHost: unknown): Promise<boolean> {
  return false;
}

/** Staging-only REST identity checks fail closed; production requests do not call this for production hosts. */
export async function isVerifiedPhoneIdentityAllowedForRequest(_userOpenId: string, _requestHost: unknown): Promise<boolean> {
  return false;
}
