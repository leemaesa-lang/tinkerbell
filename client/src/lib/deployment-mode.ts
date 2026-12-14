export type AdminDataMode = "preview" | "production" | "unavailable";

export function resolveAdminDataMode(
  isDevelopment: boolean,
  productionApiEnabled: boolean,
): AdminDataMode {
  if (isDevelopment) return "preview";
  return productionApiEnabled ? "production" : "unavailable";
}
