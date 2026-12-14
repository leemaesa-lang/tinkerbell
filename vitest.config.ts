import { defineConfig } from "vitest/config";
import path from "path";

const templateRoot = path.resolve(import.meta.dirname);

export default defineConfig({
  root: templateRoot,
  resolve: {
    alias: {
      "@": path.resolve(templateRoot, "client", "src"),
      "@shared": path.resolve(templateRoot, "shared"),
      "@assets": path.resolve(templateRoot, "attached_assets"),
      "@tinkerbell/region-picker/coupon-target": path.resolve(templateRoot, "packages/region-picker/src/coupon-target.ts"),
      "@tinkerbell/region-picker/regions": path.resolve(templateRoot, "packages/region-picker/src/regions.ts"),
      "@tinkerbell/region-picker": path.resolve(templateRoot, "packages/region-picker/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: [
      "client/src/components/ManusAdminGate.test.ts",
      "client/src/lib/deployment-mode.test.ts",
      "client/src/lib/admin-preview-health.test.ts",
      "server/**/*.test.ts",
      "server/**/*.spec.ts",
      "consumer/server/coupon-region-target.test.ts",
      "consumer/client/src/lib/home-coupon-feed.test.ts",
      "consumer/client/src/components/PhoneOnboardingGate.test.ts",
      "consumer/client/src/lib/kakao-inapp-browser.test.ts",
      "consumer/client/src/lib/pwa-install.test.ts",
      "consumer/client/src/lib/pwa-static-contract.test.ts",
      "consumer/client/src/lib/coupon-card-size-consistency.test.ts",
      "consumer/client/src/lib/geolocation-permission.test.ts",
      "consumer/client/src/lib/geolocation-sort.test.ts",
      "consumer/client/src/components/community/CommunityMarketplace.test.ts",
      "merchant/server/business/staging-preview-workspace.test.ts",
      "merchant/client/src/lib/staging-workspace-selection.test.ts",
      "merchant/client/src/api/no-account-screen.test.ts",
      "packages/**/*.test.ts",
      "scripts/**/*.test.ts",
      "shared/**/*.test.ts",
      "shared/**/*.spec.ts",
    ],
  },
});
