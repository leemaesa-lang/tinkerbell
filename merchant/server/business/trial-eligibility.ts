export type TrialDemographicRules = {
  minorRestricted: boolean;
  requiredGender: string;
  requiredAgeBands: readonly string[];
};

export type ConsumerDemographics = {
  gender: string | null;
  ageBand: string | null;
  regionCode?: string | null;
};

/** Existing Merchant-only paths stay fail-closed for restricted campaigns. */
export function trialCampaignMatchesDemographics(
  campaign: TrialDemographicRules,
  profile: ConsumerDemographics,
): boolean {
  if (campaign.minorRestricted) return false;
  if (campaign.requiredGender !== "all" && campaign.requiredGender !== profile.gender) return false;
  return campaign.requiredAgeBands.length === 0
    || campaign.requiredAgeBands.includes("all")
    || campaign.requiredAgeBands.includes(profile.ageBand ?? "");
}

/** Consumer production paths may reveal restricted campaigns only after trusted adult verification. */
export function trialCampaignMatchesConsumer(
  campaign: TrialDemographicRules,
  profile: ConsumerDemographics | null,
  isVerifiedAdult: boolean,
): boolean {
  if (!profile && (campaign.requiredGender !== "all" || (campaign.requiredAgeBands.length > 0 && !campaign.requiredAgeBands.includes("all")))) return false;
  if (campaign.minorRestricted && !isVerifiedAdult) return false;
  if (!profile) return true;
  if (campaign.requiredGender !== "all" && campaign.requiredGender !== profile.gender) return false;
  return campaign.requiredAgeBands.length === 0
    || campaign.requiredAgeBands.includes("all")
    || campaign.requiredAgeBands.includes(profile.ageBand ?? "");
}

/** Empty target means no regional restriction; otherwise an explicitly selected 10-digit dong must overlap. */
export function trialCampaignMatchesRegion(
  targetRegionCodes: readonly string[],
  selectedRegionCodes: readonly string[],
): boolean {
  if (targetRegionCodes.length === 0) return true;
  if (selectedRegionCodes.length === 0) return false;
  const selected = new Set(selectedRegionCodes);
  return targetRegionCodes.some(code => selected.has(code));
}

/** Trial visits and reservations use 30-minute slots, consistently enforced by the API and UI. */
export function isHalfHourTimeSlot(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):(?:00|30)$/.test(value);
}

export function isValidTrialDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
