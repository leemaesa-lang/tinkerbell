import { stagingAudienceForHost } from "../../shared/staging-host-policy";

export interface ConsumerRestStagingAccessDecision {
  allowed: boolean;
  status: number;
}

/**
 * Do not change normal production REST behavior. Exact configured staging hosts
 * remain unavailable until the staging runtime and verified identity flow exist.
 */
export function decideConsumerRestStagingAccess(host: unknown, _hasVerifiedPhoneSession: boolean): ConsumerRestStagingAccessDecision {
  if (stagingAudienceForHost(host) === null) return { allowed: true, status: 200 };
  return { allowed: false, status: 404 };
}
