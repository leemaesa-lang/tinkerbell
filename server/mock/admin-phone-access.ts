export type AdminPhoneViewer = { openId: string; role: string } | null;

/** Strict identity/allowlist gate for production and non-list contact routes; no dev bypass. */
export function isSuperAdminPhoneViewer(
  user: AdminPhoneViewer,
  allowlist = process.env.TINKERBELL_SUPER_ADMIN_OPEN_IDS ?? "",
): boolean {
  if (!user || user.role !== "admin" || !user.openId.trim()) return false;
  const allowedOpenIds = new Set(allowlist.split(/[\s,]+/).map((value) => value.trim()).filter(Boolean));
  return allowedOpenIds.has(user.openId);
}

/**
 * Development-only convenience for synthetic Member/Partner list previews.
 * Call only after adminOrPreviewProcedure and assertAdminMembersMockOnly; production
 * contact paths must continue to use isSuperAdminPhoneViewer directly.
 */
export function canRevealMemberPartnerPreviewPhones(
  user: AdminPhoneViewer,
  allowlist = process.env.TINKERBELL_SUPER_ADMIN_OPEN_IDS ?? "",
): boolean {
  if (process.env.NODE_ENV === "development") return true;
  return isSuperAdminPhoneViewer(user, allowlist);
}
